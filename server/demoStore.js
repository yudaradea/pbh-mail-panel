function nowDateParts() {
  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  const time = now.toTimeString().slice(0, 8);
  return { date, time };
}

export class DemoStore {
  constructor() {
    this.domain = process.env.HESTIA_DOMAIN || 'purnabajaharsco.co.id';
    this.user = process.env.HESTIA_USER || 'adminPBH';
    this.webmailUrl = process.env.WEBMAIL_URL || `https://webmail.${this.domain}`;
    this.mailHost = process.env.MAIL_HOST || `mail.${this.domain}`;
    this.vpsQuotaMb = 122880; // 120 GB
    this.systemOverheadMb = 4096; // 4 GB OS & log overhead simulation
    this.lastRefreshedAt = new Date().toISOString();

    this.accounts = [
      {
        account: 'irvan.amir',
        email: `irvan.amir@${this.domain}`,
        diskUsedMb: 25,
        quotaMb: 2048,
        aliases: [],
        forwards: [],
        fwdOnly: false,
        suspended: false,
        createdDate: '2026-12-20',
        createdTime: '22:18:10',
      },
      {
        account: 'yudaaradea',
        email: `yudaaradea@${this.domain}`,
        diskUsedMb: 1,
        quotaMb: 1024,
        aliases: ['yuda'],
        forwards: [],
        fwdOnly: false,
        suspended: false,
        createdDate: '2026-12-20',
        createdTime: '22:16:04',
      },
      {
        account: 'finance',
        email: `finance@${this.domain}`,
        diskUsedMb: 1420,
        quotaMb: 5120,
        aliases: ['invoice', 'billing'],
        forwards: ['accounting@purnabajaharsco.co.id'],
        fwdOnly: false,
        suspended: false,
        createdDate: '2026-11-12',
        createdTime: '09:30:00',
      },
      {
        account: 'hrd',
        email: `hrd@${this.domain}`,
        diskUsedMb: 890,
        quotaMb: 2048,
        aliases: ['career'],
        forwards: [],
        fwdOnly: false,
        suspended: false,
        createdDate: '2026-10-03',
        createdTime: '14:15:22',
      },
      {
        account: 'info',
        email: `info@${this.domain}`,
        diskUsedMb: 320,
        quotaMb: 2048,
        aliases: ['contact'],
        forwards: ['yudaaradea@purnabajaharsco.co.id'],
        fwdOnly: false,
        suspended: false,
        createdDate: '2026-09-18',
        createdTime: '10:05:40',
      },
      {
        account: 'ex.staff',
        email: `ex.staff@${this.domain}`,
        diskUsedMb: 150,
        quotaMb: 1024,
        aliases: [],
        forwards: [],
        fwdOnly: false,
        suspended: true,
        createdDate: '2026-04-21',
        createdTime: '08:42:11',
      },
    ];
  }

  getOverview() {
    const mailDiskUsedMb = Math.round(
      this.accounts.reduce((sum, acc) => sum + acc.diskUsedMb, 0) * 100
    ) / 100;
    const allocatedQuotaMb = this.accounts.reduce(
      (sum, acc) => (typeof acc.quotaMb === 'number' ? sum + acc.quotaMb : sum),
      0
    );

    return {
      demoMode: true,
      domain: this.domain,
      hestiaUser: this.user,
      webmailUrl: this.webmailUrl,
      mailHost: this.mailHost,
      vpsQuotaMb: this.vpsQuotaMb,
      vpsUsedMb: mailDiskUsedMb + this.systemOverheadMb,
      mailDiskUsedMb,
      allocatedQuotaMb,
      lastRefreshedAt: this.lastRefreshedAt,
      accounts: this.accounts.map((acc) => ({
        ...acc,
        aliases: [...acc.aliases],
        forwards: [...acc.forwards],
      })),
    };
  }

  findAccount(account) {
    return this.accounts.find((item) => item.account === account);
  }

  async createAccount({ account, quotaMb, aliases = [], forwards = [] }) {
    if (this.findAccount(account)) {
      const error = new Error(`Akun ${account}@${this.domain} sudah ada.`);
      error.status = 409;
      throw error;
    }
    const { date, time } = nowDateParts();
    this.accounts.push({
      account,
      email: `${account}@${this.domain}`,
      diskUsedMb: 0,
      quotaMb,
      aliases: [...aliases],
      forwards: [...forwards],
      fwdOnly: false,
      suspended: false,
      createdDate: date,
      createdTime: time,
    });
    return this.getOverview();
  }

  async updateAccount(account, { quotaMb, aliases, forwards }) {
    const target = this.findAccount(account);
    if (!target) {
      const error = new Error('Akun email tidak ditemukan.');
      error.status = 404;
      throw error;
    }
    if (quotaMb !== undefined) target.quotaMb = quotaMb;
    if (Array.isArray(aliases)) target.aliases = [...aliases];
    if (Array.isArray(forwards)) target.forwards = [...forwards];
    return this.getOverview();
  }

  async suspendAccount(account) {
    const target = this.findAccount(account);
    if (!target) {
      const error = new Error('Akun email tidak ditemukan.');
      error.status = 404;
      throw error;
    }
    target.suspended = true;
    return this.getOverview();
  }

  async unsuspendAccount(account) {
    const target = this.findAccount(account);
    if (!target) {
      const error = new Error('Akun email tidak ditemukan.');
      error.status = 404;
      throw error;
    }
    target.suspended = false;
    return this.getOverview();
  }

  async deleteAccount(account) {
    const index = this.accounts.findIndex((item) => item.account === account);
    if (index === -1) {
      const error = new Error('Akun email tidak ditemukan.');
      error.status = 404;
      throw error;
    }
    this.accounts.splice(index, 1);
    return this.getOverview();
  }

  async refreshStorage() {
    this.lastRefreshedAt = new Date().toISOString();
    return this.getOverview();
  }
}
