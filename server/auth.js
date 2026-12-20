import crypto from 'crypto';

const COOKIE_NAME = 'pbh_session';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 jam

function getSecret() {
  return process.env.SESSION_SECRET || 'pbh-fallback-dev-secret-change-in-production';
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signPayload(payloadB64) {
  return crypto
    .createHmac('sha256', getSecret())
    .update(payloadB64)
    .digest('base64url');
}

export function createSessionToken(username) {
  const payload = {
    u: username,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signPayload(payloadB64);
  return `${payloadB64}.${signature}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, signature] = parts;
  const expectedSig = signPayload(payloadB64);
  if (!safeEqual(signature, expectedSig)) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!payload?.u || typeof payload.exp !== 'number') return null;
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function isCookieSecure(req) {
  if (process.env.COOKIE_SECURE === 'true') return true;
  if (process.env.COOKIE_SECURE === 'false') return false;
  return req.secure || req.headers['x-forwarded-proto'] === 'https';
}

export function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  const session = verifySessionToken(token);
  if (!session) {
    return res.status(401).json({ error: 'Sesi berakhir atau belum login. Silakan masuk kembali.' });
  }
  req.adminUser = session.u;
  return next();
}

export function getConfiguredDomains() {
  const fallbackDomain = (process.env.HESTIA_DOMAIN || 'purnabajaharsco.co.id').trim().toLowerCase();
  const raw = (process.env.HESTIA_DOMAINS || '').trim();

  if (!raw) {
    return [
      {
        domain: fallbackDomain,
        label: 'Pegawai',
        role: 'pegawai',
      },
    ];
  }

  const parsed = raw
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry, idx) => {
      const [domainPart, labelPart] = entry.split(':').map((s) => (s || '').trim());
      const domain = domainPart.toLowerCase();
      const label = labelPart || (idx === 0 ? 'Pegawai' : domain.split('.')[0]);
      const role = label
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || `domain-${idx + 1}`;
      return { domain, label, role };
    })
    .filter((item) => Boolean(item.domain));

  if (parsed.length === 0) {
    return [{ domain: fallbackDomain, label: 'Pegawai', role: 'pegawai' }];
  }

  return parsed;
}

export function getPublicConfig() {
  const demoMode = String(process.env.DEMO_MODE || 'true').toLowerCase() === 'true';
  const domains = getConfiguredDomains();
  const primaryDomain = domains[0]?.domain || process.env.HESTIA_DOMAIN || 'purnabajaharsco.co.id';
  return {
    demoMode,
    domain: primaryDomain,
    domains,
    webmailUrl: process.env.WEBMAIL_URL || `https://webmail.${primaryDomain}`,
    mailHost: process.env.MAIL_HOST || `mail.${primaryDomain}`,
    hestiaUser: process.env.HESTIA_USER || 'adminPBH',
  };
}

export function mountAuthRoutes(app) {
  app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body || {};
    const expectedUser = process.env.ADMIN_USERNAME || 'admin';
    const expectedPass = process.env.ADMIN_PASSWORD || '';

    if (!expectedPass) {
      return res.status(500).json({ error: 'ADMIN_PASSWORD belum diatur di server (.env).' });
    }

    const userMatch = safeEqual(String(username || '').trim(), expectedUser);
    const passMatch = safeEqual(String(password || ''), expectedPass);

    if (!userMatch || !passMatch) {
      return res.status(401).json({ error: 'Username atau password salah.' });
    }

    const token = createSessionToken(expectedUser);
    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isCookieSecure(req),
      maxAge: SESSION_TTL_MS,
      path: '/',
    });

    return res.json({
      authenticated: true,
      username: expectedUser,
      ...getPublicConfig(),
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    res.clearCookie(COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isCookieSecure(req),
      path: '/',
    });
    return res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    const token = req.cookies?.[COOKIE_NAME];
    const session = verifySessionToken(token);
    const config = getPublicConfig();

    if (!session) {
      return res.json({
        authenticated: false,
        ...config,
      });
    }

    return res.json({
      authenticated: true,
      username: session.u,
      ...config,
    });
  });
}
