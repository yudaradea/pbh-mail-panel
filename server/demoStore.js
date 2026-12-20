import { getConfiguredDomains } from './auth.js';

function nowDateParts() {
  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  const time = now.toTimeString().slice(0, 8);
  return { date, time };
}

export class DemoStore {
  constructor() {
    this.domainConfigs = getConfiguredDomains();
    this.primaryCfg = this.domainConfigs[0] || {
      domain: 'purnabajaharsco.co.id',
      label: 'Pegawai',
      role: 'pegawai',
    };
    this.mitraCfg = this.domainConfigs[1] || {
      domain: `mitra.${this.primaryCfg.domain}`,
      label: 'Mitra',
      role: 'mitra',
    };

    this.domain = this.primaryCfg.domain;
    this.user = process.env.HESTIA_USER || 'adminPBH';
    this.webmailUrl = process.env.WEBMAIL_URL || `https://webmail.${this.domain}`;
    this.mailHost = process.env.MAIL_HOST || `mail.${this.domain}`;
    this.vpsQuotaMb = 122880; // 120 GB
    this.systemOverheadMb = 4096; // 4 GB OS & log overhead simulation
    this.lastRefreshedAt = new Date().toISOString();

    this.accounts = [
      {
        account: 'irvan.amir',
        email: `irvan.amir@${this.primaryCfg.domain}`,
        domain: this.primaryCfg.domain,
        domainLabel: this.primaryCfg.label,
        role: this.primaryCfg.role,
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
        email: `yudaaradea@${this.primaryCfg.domain}`,
        domain: this.primaryCfg.domain,
        domainLabel: this.primaryCfg.label,
        role: this.primaryCfg.role,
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
        email: `finance@${this.primaryCfg.domain}`,
        domain: this.primaryCfg.domain,
        domainLabel: this.primaryCfg.label,
        role: this.primaryCfg.role,
        diskUsedMb: 1420,
        quotaMb: 5120,
        aliases: ['invoice', 'billing'],
        forwards: [`accounting@${this.primaryCfg.domain}`],
        fwdOnly: false,
        suspended: false,
        createdDate: '2026-11-12',
        createdTime: '09:30:00',
      },
      {
        account: 'hrd',
        email: `hrd@${this.primaryCfg.domain}`,
        domain: this.primaryCfg.domain,
        domainLabel: this.primaryCfg.label,
        role: this.primaryCfg.role,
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
        email: `info@${this.primaryCfg.domain}`,
        domain: this.primaryCfg.domain,
        domainLabel: this.primaryCfg.label,
        role: this.primaryCfg.role,
        diskUsedMb: 320,
        quotaMb: 2048,
        aliases: ['contact'],
        forwards: [`yudaaradea@${this.primaryCfg.domain}`],
        fwdOnly: false,
        suspended: false,
        createdDate: '2026-09-18',
        createdTime: '10:05:40',
      },
      {
        account: 'ex.staff',
        email: `ex.staff@${this.primaryCfg.domain}`,
        domain: this.primaryCfg.domain,
        domainLabel: this.primaryCfg.label,
        role: this.primaryCfg.role,
        diskUsedMb: 150,
        quotaMb: 1024,
        aliases: [],
        forwards: [],
        fwdOnly: false,
        suspended: true,
        createdDate: '2026-04-21',
        createdTime: '08:42:11',
      },
      // Sample accounts for Mitra subdomain
      {
        account: 'yuda',
        email: `yuda@${this.mitraCfg.domain}`,
        domain: this.mitraCfg.domain,
        domainLabel: this.mitraCfg.label,
        role: this.mitraCfg.role,
        diskUsedMb: 18,
        quotaMb: 1024,
        aliases: [],
        forwards: [],
        fwdOnly: false,
        suspended: false,
        createdDate: '2026-12-20',
        createdTime: '23:55:00',
      },
      {
        account: 'vendor.logistik',
        email: `vendor.logistik@${this.mitraCfg.domain}`,
        domain: this.mitraCfg.domain,
        domainLabel: this.mitraCfg.label,
        role: this.mitraCfg.role,
        diskUsedMb: 245,
        quotaMb: 2048,
        aliases: ['logistik'],
        forwards: [],
        fwdOnly: false,
        suspended: false,
        createdDate: '2026-12-08',
        createdTime: '11:20:00',
      },
      {
        account: 'partner.steel',
        email: `partner.steel@${this.mitraCfg.domain}`,
        domain: this.mitraCfg.domain,
        domainLabel: this.mitraCfg.label,
        role: this.mitraCfg.role,
        diskUsedMb: 410,
        quotaMb: 2048,
        aliases: [],
        forwards: [`info@${this.primaryCfg.domain}`],
        fwdOnly: false,
        suspended: false,
        createdDate: '2026-11-29',
        createdTime: '15:05:12',
      },
    ];
  }

  resolveDomainConfig(requestedDomain) {
    const clean = String(requestedDomain || this.domain).trim().toLowerCase();
    const matched = this.domainConfigs.find((cfg) => cfg.domain === clean);
    if (!matched) {
      const error = new Error(`Domain "${clean}" tidak terdaftar pada konfigurasi Mail Console.`);
      error.status = 400;
      throw error;
    }
    return matched;
  }

  getOverview() {
    const mailDiskUsedMb = Math.round(
      this.accounts.reduce((sum, acc) => sum + acc.diskUsedMb, 0) * 100
    ) / 100;
    const allocatedQuotaMb = this.accounts.reduce(
      (sum, acc) => (typeof acc.quotaMb === 'number' ? sum + acc.quotaMb : sum),
      0
    );
    const domains = this.domainConfigs.map((cfg) => ({
      domain: cfg.domain,
      label: cfg.label,
      role: cfg.role,
      configured: true,
      accountCount: this.accounts.filter((a) => a.domain === cfg.domain).length,
    }));

    return {
      demoMode: true,
      domain: this.domain,
      domains,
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

  findAccount(domain, account) {
    return this.accounts.find((item) => item.domain === domain && item.account === account);
  }

  async createAccount({ domain, account, quotaMb, aliases = [], forwards = [] }) {
    const cfg = this.resolveDomainConfig(domain);
    if (this.findAccount(cfg.domain, account)) {
      const error = new Error(`Akun ${account}@${cfg.domain} sudah ada.`);
      error.status = 409;
      throw error;
    }
    const { date, time } = nowDateParts();
    this.accounts.push({
      account,
      email: `${account}@${cfg.domain}`,
      domain: cfg.domain,
      domainLabel: cfg.label,
      role: cfg.role,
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

  async updateAccount(domain, account, { quotaMb, aliases, forwards }) {
    const cfg = this.resolveDomainConfig(domain);
    const target = this.findAccount(cfg.domain, account);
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

  async suspendAccount(domain, account) {
    const cfg = this.resolveDomainConfig(domain);
    const target = this.findAccount(cfg.domain, account);
    if (!target) {
      const error = new Error('Akun email tidak ditemukan.');
      error.status = 404;
      throw error;
    }
    target.suspended = true;
    return this.getOverview();
  }

  async unsuspendAccount(domain, account) {
    const cfg = this.resolveDomainConfig(domain);
    const target = this.findAccount(cfg.domain, account);
    if (!target) {
      const error = new Error('Akun email tidak ditemukan.');
      error.status = 404;
      throw error;
    }
    target.suspended = false;
    return this.getOverview();
  }

  async deleteAccount(domain, account) {
    const cfg = this.resolveDomainConfig(domain);
    const index = this.accounts.findIndex(
      (item) => item.domain === cfg.domain && item.account === account
    );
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
