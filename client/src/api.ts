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

  updateAccount: (account: string, payload: UpdateAccountPayload) =>
    request<OverviewData>(`/api/accounts/${encodeURIComponent(account)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  suspendAccount: (account: string) =>
    request<OverviewData>(`/api/accounts/${encodeURIComponent(account)}/suspend`, {
      method: 'POST',
    }),

  unsuspendAccount: (account: string) =>
    request<OverviewData>(`/api/accounts/${encodeURIComponent(account)}/unsuspend`, {
      method: 'POST',
    }),

  deleteAccount: (account: string) =>
    request<OverviewData>(`/api/accounts/${encodeURIComponent(account)}`, {
      method: 'DELETE',
    }),

  refreshStorage: () =>
    request<OverviewData>('/api/storage/refresh', {
      method: 'POST',
    }),
};
