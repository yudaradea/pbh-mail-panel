const HESTIA_ERROR_MESSAGES = {
  1: 'Parameter perintah tidak lengkap.',
  2: 'Data atau argumen tidak valid.',
  3: 'Akun atau objek tidak ditemukan di HestiaCP.',
  4: 'Akun email atau alias tersebut sudah ada.',
  5: 'Objek sedang ditangguhkan.',
  6: 'Objek sudah dalam keadaan aktif.',
  7: 'Objek tidak dapat dihapus.',
  8: 'Melebihi batas paket/kuota user di HestiaCP.',
  9: 'Password tidak memenuhi syarat keamanan HestiaCP.',
  10: 'Akses ditolak oleh HestiaCP API (cek permission Access Key).',
  11: 'Subsystem HestiaCP dinonaktifkan.',
  12: 'Konfigurasi tidak valid.',
  13: 'Ruang disk tidak mencukupi.',
  14: 'Server sedang sibuk, silakan coba beberapa saat lagi.',
  15: 'Koneksi ke layanan mail gagal.',
  16: 'FTP/akses file gagal.',
  17: 'Database HestiaCP gagal diakses.',
  18: 'Format perintah tidak valid.',
  19: 'Nama objek mengandung karakter yang tidak diizinkan.',
  20: 'Layanan sementara tidak tersedia.',
};

function parseCsvList(value) {
  if (!value || typeof value !== 'string') return [];
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseQuotaMb(value) {
  if (value === null || value === undefined || value === '' || value === 'unlimited') {
    return 'unlimited';
  }
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? Math.round(num) : 'unlimited';
}

function parseDiskMb(value) {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : 0;
}

export class HestiaClient {
  constructor() {
    this.host = (process.env.HESTIA_HOST || '').replace(/\/+$/, '');
    this.accessKey = process.env.HESTIA_ACCESS_KEY || '';
    this.secretKey = process.env.HESTIA_SECRET_KEY || '';
    this.user = process.env.HESTIA_USER || 'adminPBH';
    this.domain = process.env.HESTIA_DOMAIN || 'purnabajaharsco.co.id';
    this.webmailUrl = process.env.WEBMAIL_URL || `https://webmail.${this.domain}`;
    this.mailHost = process.env.MAIL_HOST || `mail.${this.domain}`;

    if (String(process.env.HESTIA_INSECURE_TLS || 'false').toLowerCase() === 'true') {
      process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
    }
  }

  ensureConfigured() {
    if (!this.host || !this.accessKey || !this.secretKey) {
      throw new Error(
        'Konfigurasi HestiaCP API belum lengkap (cek HESTIA_HOST, HESTIA_ACCESS_KEY, dan HESTIA_SECRET_KEY di server/.env).'
      );
    }
  }

  async call(cmd, args = [], returnCodeOnly = true) {
    this.ensureConfigured();

    const payload = {
      access_key: this.accessKey,
      secret_key: this.secretKey,
      returncode: returnCodeOnly ? 'yes' : 'no',
      cmd,
    };

    args.forEach((arg, index) => {
      payload[`arg${index + 1}`] = String(arg);
    });

    let response;
    try {
      response = await fetch(`${this.host}/api/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(20000),
      });
    } catch (err) {
      throw new Error(`Tidak dapat terhubung ke HestiaCP (${this.host}): ${err.message}`);
    }

    const text = (await response.text()).trim();

    if (!response.ok) {
      throw new Error(`HestiaCP API mengembalikan status HTTP ${response.status}: ${text || response.statusText}`);
    }

    if (returnCodeOnly) {
      const code = Number(text);
      if (text !== '0') {
        const message = HESTIA_ERROR_MESSAGES[code] || `Operasi HestiaCP gagal (kode: ${text}).`;
        const error = new Error(message);
        error.status = code === 4 ? 409 : code === 3 ? 404 : code === 10 ? 403 : 400;
        throw error;
      }
      return true;
    }

    if (!text) return {};
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(`Respons JSON dari HestiaCP (${cmd}) tidak valid: ${text.slice(0, 200)}`);
    }
  }

  normalizeAccounts(rawMap) {
    if (!rawMap || typeof rawMap !== 'object' || Array.isArray(rawMap)) return [];
    return Object.entries(rawMap).map(([account, data]) => {
      const info = data || {};
      const quotaMb = parseQuotaMb(info.QUOTA);
      const diskUsedMb = parseDiskMb(info.U_DISK);
      return {
        account,
        email: `${account}@${this.domain}`,
        diskUsedMb,
        quotaMb,
        aliases: parseCsvList(info.ALIAS),
        forwards: parseCsvList(info.FWD),
        fwdOnly: String(info.FWD_ONLY || 'no').toLowerCase() === 'yes',
        suspended: String(info.SUSPENDED || 'no').toLowerCase() === 'yes',
        createdDate: info.DATE || '',
        createdTime: info.TIME || '',
      };
    });
  }

  async getOverview() {
    const [userRaw, accountsRaw] = await Promise.all([
      this.call('v-list-user', [this.user, 'json'], false),
      this.call('v-list-mail-accounts', [this.user, this.domain, 'json'], false),
    ]);

    const userInfo = userRaw?.[this.user] || {};
    const accounts = this.normalizeAccounts(accountsRaw);

    const vpsQuotaMb = parseQuotaMb(userInfo.DISK_QUOTA);
    const vpsUsedMb = parseDiskMb(userInfo.U_DISK);
    const mailDiskUsedFromUser = parseDiskMb(userInfo.U_DISK_MAIL);
    const mailDiskUsedSum = accounts.reduce((sum, acc) => sum + acc.diskUsedMb, 0);
    const mailDiskUsedMb = Math.max(mailDiskUsedFromUser, Math.round(mailDiskUsedSum * 100) / 100);
    const allocatedQuotaMb = accounts.reduce(
      (sum, acc) => (typeof acc.quotaMb === 'number' ? sum + acc.quotaMb : sum),
      0
    );

    return {
      demoMode: false,
      domain: this.domain,
      hestiaUser: this.user,
      webmailUrl: this.webmailUrl,
      mailHost: this.mailHost,
      vpsQuotaMb,
      vpsUsedMb,
      mailDiskUsedMb,
      allocatedQuotaMb,
      lastRefreshedAt: new Date().toISOString(),
      accounts,
    };
  }

  async createAccount({ account, password, quotaMb, aliases = [], forwards = [] }) {
    const quotaArg = quotaMb === 'unlimited' ? 'unlimited' : String(quotaMb);
    await this.call('v-add-mail-account', [this.user, this.domain, account, password, quotaArg], true);

    for (const alias of aliases) {
      await this.call('v-add-mail-account-alias', [this.user, this.domain, account, alias], true);
    }

    for (const fwd of forwards) {
      await this.call('v-add-mail-account-forward', [this.user, this.domain, account, fwd], true);
    }

    return this.getOverview();
  }

  async updateAccount(account, { password, quotaMb, aliases, forwards }) {
    const accountsRaw = await this.call('v-list-mail-accounts', [this.user, this.domain, 'json'], false);
    const currentList = this.normalizeAccounts(accountsRaw);
    const current = currentList.find((item) => item.account === account);
    if (!current) {
      const error = new Error('Akun email tidak ditemukan.');
      error.status = 404;
      throw error;
    }

    if (password && password.length > 0) {
      await this.call('v-change-mail-account-password', [this.user, this.domain, account, password], true);
    }

    if (quotaMb !== undefined && quotaMb !== current.quotaMb) {
      const quotaArg = quotaMb === 'unlimited' ? 'unlimited' : String(quotaMb);
      await this.call('v-change-mail-account-quota', [this.user, this.domain, account, quotaArg], true);
    }

    if (Array.isArray(aliases)) {
      const toAdd = aliases.filter((a) => !current.aliases.includes(a));
      const toRemove = current.aliases.filter((a) => !aliases.includes(a));
      for (const alias of toAdd) {
        await this.call('v-add-mail-account-alias', [this.user, this.domain, account, alias], true);
      }
      for (const alias of toRemove) {
        await this.call('v-delete-mail-account-alias', [this.user, this.domain, account, alias], true);
      }
    }

    if (Array.isArray(forwards)) {
      const toAdd = forwards.filter((f) => !current.forwards.includes(f));
      const toRemove = current.forwards.filter((f) => !forwards.includes(f));
      for (const fwd of toAdd) {
        await this.call('v-add-mail-account-forward', [this.user, this.domain, account, fwd], true);
      }
      for (const fwd of toRemove) {
        await this.call('v-delete-mail-account-forward', [this.user, this.domain, account, fwd], true);
      }
    }

    return this.getOverview();
  }

  async suspendAccount(account) {
    await this.call('v-suspend-mail-account', [this.user, this.domain, account], true);
    return this.getOverview();
  }

  async unsuspendAccount(account) {
    await this.call('v-unsuspend-mail-account', [this.user, this.domain, account], true);
    return this.getOverview();
  }

  async deleteAccount(account) {
    await this.call('v-delete-mail-account', [this.user, this.domain, account], true);
    return this.getOverview();
  }

  async refreshStorage() {
    await this.call('v-update-mail-domains-disk', [this.user], true);
    await this.call('v-update-user-disk', [this.user], true);
    return this.getOverview();
  }
}
