import type {
  AuthInfo,
  CreateAccountPayload,
  OverviewData,
  UpdateAccountPayload,
} from './types';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data?.error || `Permintaan gagal (status ${response.status}).`);
  }

  return data as T;
}

function accountPath(domain: string, account: string): string {
  return `/api/accounts/${encodeURIComponent(domain)}/${encodeURIComponent(account)}`;
}

export const api = {
  getMe: () => request<AuthInfo>('/api/auth/me'),

  login: (username: string, password: string) =>
    request<AuthInfo>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  logout: () =>
    request<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),

  getOverview: () => request<OverviewData>('/api/overview'),

  createAccount: (payload: CreateAccountPayload) =>
    request<OverviewData>('/api/accounts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateAccount: (domain: string, account: string, payload: UpdateAccountPayload) =>
    request<OverviewData>(accountPath(domain, account), {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  suspendAccount: (domain: string, account: string) =>
    request<OverviewData>(`${accountPath(domain, account)}/suspend`, {
      method: 'POST',
    }),

  unsuspendAccount: (domain: string, account: string) =>
    request<OverviewData>(`${accountPath(domain, account)}/unsuspend`, {
      method: 'POST',
    }),

  deleteAccount: (domain: string, account: string) =>
    request<OverviewData>(accountPath(domain, account), {
      method: 'DELETE',
    }),

  refreshStorage: () =>
    request<OverviewData>('/api/storage/refresh', {
      method: 'POST',
    }),
};
