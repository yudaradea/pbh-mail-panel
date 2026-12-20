import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { mountAuthRoutes, requireAuth, getPublicConfig, getConfiguredDomains } from './auth.js';
import { HestiaClient } from './hestiaClient.js';
import { DemoStore } from './demoStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '.env') });

const app = express();
app.set('trust proxy', 1);

const PORT = Number(process.env.PORT || 4000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const isDemoMode = String(process.env.DEMO_MODE || 'true').toLowerCase() === 'true';

const store = isDemoMode ? new DemoStore() : new HestiaClient();
const defaultDomain = getConfiguredDomains()[0]?.domain || 'purnabajaharsco.co.id';

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || origin === CLIENT_ORIGIN || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

const ACCOUNT_REGEX = /^[a-z0-9._-]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeAccountName(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .split('@')[0];
}

function sanitizeDomain(raw) {
  return String(raw || defaultDomain).trim().toLowerCase();
}

function normalizeQuota(raw) {
  if (raw === 'unlimited' || raw === '' || raw === null || raw === undefined) {
    return 'unlimited';
  }
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) {
    throw Object.assign(new Error('Kuota harus berupa angka lebih dari 0 (MB) atau "unlimited".'), {
      status: 400,
    });
  }
  return Math.round(num);
}

function normalizeAliases(raw) {
  if (!raw) return [];
  const list = Array.isArray(raw) ? raw : String(raw).split(/[\n,]+/);
  const cleaned = [...new Set(list.map((a) => sanitizeAccountName(a)).filter(Boolean))];
  for (const alias of cleaned) {
    if (!ACCOUNT_REGEX.test(alias)) {
      throw Object.assign(new Error(`Alias "${alias}" tidak valid. Gunakan huruf kecil, angka, titik, strip, atau garis bawah.`), {
        status: 400,
      });
    }
  }
  return cleaned;
}

function normalizeForwards(raw) {
  if (!raw) return [];
  const list = Array.isArray(raw) ? raw : String(raw).split(/[\n,]+/);
  const cleaned = [...new Set(list.map((f) => String(f).trim().toLowerCase()).filter(Boolean))];
  for (const fwd of cleaned) {
    if (!EMAIL_REGEX.test(fwd)) {
      throw Object.assign(new Error(`Alamat forwarding "${fwd}" tidak valid.`), {
        status: 400,
      });
    }
  }
  return cleaned;
}

function buildUpdatePayload(body) {
  const updates = {};
  if (body?.password !== undefined && body.password !== '') {
    const password = String(body.password);
    if (password.length < 8) {
      throw Object.assign(new Error('Password baru minimal 8 karakter.'), { status: 400 });
    }
    updates.password = password;
  }
  if (body?.quotaMb !== undefined) {
    updates.quotaMb = normalizeQuota(body.quotaMb);
  }
  if (body?.aliases !== undefined) {
    updates.aliases = normalizeAliases(body.aliases);
  }
  if (body?.forwards !== undefined) {
    updates.forwards = normalizeForwards(body.forwards);
  }
  return updates;
}

function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// Public health endpoint
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ...getPublicConfig() });
});

// Auth endpoints
mountAuthRoutes(app);

// Protected mail management endpoints
app.get(
  '/api/overview',
  requireAuth,
  asyncHandler(async (_req, res) => {
    const data = await store.getOverview();
    res.json(data);
  })
);

app.post(
  '/api/accounts',
  requireAuth,
  asyncHandler(async (req, res) => {
    const domain = sanitizeDomain(req.body?.domain);
    const account = sanitizeAccountName(req.body?.account);
    const password = String(req.body?.password || '');
    const quotaMb = normalizeQuota(req.body?.quotaMb);
    const aliases = normalizeAliases(req.body?.aliases);
    const forwards = normalizeForwards(req.body?.forwards);

    if (!account || !ACCOUNT_REGEX.test(account)) {
      return res.status(400).json({
        error: 'Nama akun hanya boleh berisi huruf kecil, angka, titik (.), garis bawah (_), atau strip (-).',
      });
    }
    if (account.startsWith('.') || account.endsWith('.') || account.includes('..')) {
      return res.status(400).json({ error: 'Format nama akun email tidak valid.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password minimal 8 karakter.' });
    }

    const overview = await store.createAccount({ domain, account, password, quotaMb, aliases, forwards });
    return res.status(201).json(overview);
  })
);

// Domain-scoped account routes (primary)
app.put(
  '/api/accounts/:domain/:account',
  requireAuth,
  asyncHandler(async (req, res) => {
    const domain = sanitizeDomain(req.params.domain);
    const account = sanitizeAccountName(req.params.account);
    if (!account || !ACCOUNT_REGEX.test(account)) {
      return res.status(400).json({ error: 'Nama akun tidak valid.' });
    }
    const updates = buildUpdatePayload(req.body);
    const overview = await store.updateAccount(domain, account, updates);
    return res.json(overview);
  })
);

app.post(
  '/api/accounts/:domain/:account/suspend',
  requireAuth,
  asyncHandler(async (req, res) => {
    const domain = sanitizeDomain(req.params.domain);
    const account = sanitizeAccountName(req.params.account);
    if (!account || !ACCOUNT_REGEX.test(account)) {
      return res.status(400).json({ error: 'Nama akun tidak valid.' });
    }
    const overview = await store.suspendAccount(domain, account);
    return res.json(overview);
  })
);

app.post(
  '/api/accounts/:domain/:account/unsuspend',
  requireAuth,
  asyncHandler(async (req, res) => {
    const domain = sanitizeDomain(req.params.domain);
    const account = sanitizeAccountName(req.params.account);
    if (!account || !ACCOUNT_REGEX.test(account)) {
      return res.status(400).json({ error: 'Nama akun tidak valid.' });
    }
    const overview = await store.unsuspendAccount(domain, account);
    return res.json(overview);
  })
);

app.delete(
  '/api/accounts/:domain/:account',
  requireAuth,
  asyncHandler(async (req, res) => {
    const domain = sanitizeDomain(req.params.domain);
    const account = sanitizeAccountName(req.params.account);
    if (!account || !ACCOUNT_REGEX.test(account)) {
      return res.status(400).json({ error: 'Nama akun tidak valid.' });
    }
    const overview = await store.deleteAccount(domain, account);
    return res.json(overview);
  })
);

// Legacy single-domain routes (fallback targeting primary domain)
app.put(
  '/api/accounts/:account',
  requireAuth,
  asyncHandler(async (req, res) => {
    const account = sanitizeAccountName(req.params.account);
    if (!account || !ACCOUNT_REGEX.test(account)) {
      return res.status(400).json({ error: 'Nama akun tidak valid.' });
    }
    const updates = buildUpdatePayload(req.body);
    const overview = await store.updateAccount(defaultDomain, account, updates);
    return res.json(overview);
  })
);

app.post(
  '/api/accounts/:account/suspend',
  requireAuth,
  asyncHandler(async (req, res) => {
    const account = sanitizeAccountName(req.params.account);
    if (!account || !ACCOUNT_REGEX.test(account)) {
      return res.status(400).json({ error: 'Nama akun tidak valid.' });
    }
    const overview = await store.suspendAccount(defaultDomain, account);
    return res.json(overview);
  })
);

app.post(
  '/api/accounts/:account/unsuspend',
  requireAuth,
  asyncHandler(async (req, res) => {
    const account = sanitizeAccountName(req.params.account);
    if (!account || !ACCOUNT_REGEX.test(account)) {
      return res.status(400).json({ error: 'Nama akun tidak valid.' });
    }
    const overview = await store.unsuspendAccount(defaultDomain, account);
    return res.json(overview);
  })
);

app.delete(
  '/api/accounts/:account',
  requireAuth,
  asyncHandler(async (req, res) => {
    const account = sanitizeAccountName(req.params.account);
    if (!account || !ACCOUNT_REGEX.test(account)) {
      return res.status(400).json({ error: 'Nama akun tidak valid.' });
    }
    const overview = await store.deleteAccount(defaultDomain, account);
    return res.json(overview);
  })
);

app.post(
  '/api/storage/refresh',
  requireAuth,
  asyncHandler(async (_req, res) => {
    const overview = await store.refreshStorage();
    return res.json(overview);
  })
);

// Serve built React frontend if present
const clientDistPath = path.resolve(__dirname, '../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
    }
    return res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// Centralized error handler
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  console.error('[PBH Mail API Error]', err.message);
  res.status(status).json({ error: err.message || 'Terjadi kesalahan pada server.' });
});

app.listen(PORT, () => {
  console.log(
    `[PBH Mail Console] Server berjalan di http://localhost:${PORT} (mode: ${isDemoMode ? 'DEMO' : 'LIVE HestiaCP'})`
  );
});
