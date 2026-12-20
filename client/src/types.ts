export type QuotaValue = number | 'unlimited';

export interface DomainConfig {
  domain: string;
  label: string;
  role: string;
  configured?: boolean;
  accountCount?: number;
}

export interface MailAccount {
  account: string;
  email: string;
  domain: string;
  domainLabel: string;
  role: string;
  diskUsedMb: number;
  quotaMb: QuotaValue;
  aliases: string[];
  forwards: string[];
  fwdOnly: boolean;
  suspended: boolean;
  createdDate: string;
  createdTime: string;
}

export interface OverviewData {
  demoMode: boolean;
  domain: string;
  domains: DomainConfig[];
  hestiaUser: string;
  webmailUrl: string;
  mailHost: string;
  vpsQuotaMb: QuotaValue;
  vpsUsedMb: number;
  mailDiskUsedMb: number;
  allocatedQuotaMb: number;
  lastRefreshedAt: string;
  accounts: MailAccount[];
}

export interface AuthInfo {
  authenticated: boolean;
  username?: string;
  demoMode: boolean;
  domain: string;
  domains?: DomainConfig[];
  webmailUrl: string;
  mailHost: string;
  hestiaUser: string;
}

export interface CreateAccountPayload {
  domain: string;
  account: string;
  password: string;
  quotaMb: QuotaValue;
  aliases: string[];
  forwards: string[];
}

export interface UpdateAccountPayload {
  password?: string;
  quotaMb?: QuotaValue;
  aliases?: string[];
  forwards?: string[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export type NavTab = 'accounts' | 'settings';
