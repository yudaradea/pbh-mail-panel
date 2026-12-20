import type { QuotaValue } from '../types';

export function formatSize(mb: QuotaValue): string {
  if (mb === 'unlimited') return 'Unlimited';
  if (!Number.isFinite(mb) || mb <= 0) return '0 MB';
  if (mb >= 1024) {
    const gb = mb / 1024;
    if (gb % 1 === 0) return `${gb.toFixed(0)} GB`;
    const displayGb = gb % 1 > 0.995 ? Math.floor(gb * 100) / 100 : gb;
    return `${displayGb.toFixed(2)} GB`;
  }
  return `${mb % 1 === 0 ? mb.toFixed(0) : mb.toFixed(1)} MB`;
}

export function calcPercent(usedMb: number, quotaMb: QuotaValue): number {
  if (quotaMb === 'unlimited' || quotaMb <= 0) return 0;
  const pct = (usedMb / quotaMb) * 100;
  return Math.min(100, Math.max(0, Math.round(pct * 100) / 100));
}

export function formatPercentLabel(usedMb: number, quotaMb: QuotaValue): string {
  if (quotaMb === 'unlimited' || quotaMb <= 0 || usedMb <= 0) return '0%';
  const rawPct = (usedMb / quotaMb) * 100;
  if (rawPct < 0.01) return '< 0.01%';
  if (rawPct < 0.1) return `${rawPct.toFixed(2)}%`;
  return `${rawPct.toFixed(1)}%`;
}

export function getStorageBarColor(percent: number): string {
  if (percent >= 90) return 'bg-[#E83E1C]';
  if (percent >= 75) return 'bg-amber-500';
  return 'bg-[#8AC53F]';
}

export function getStorageTextColor(percent: number): string {
  if (percent >= 90) return 'text-[#E83E1C]';
  if (percent >= 75) return 'text-amber-600';
  return 'text-[#5A8D1E]';
}

export function getInitials(account: string): string {
  const parts = account.split(/[._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return account.slice(0, 2).toUpperCase();
}

export function getAvatarTone(account: string): string {
  const tones = [
    'bg-[#FEF2EF] text-[#E83E1C] border-[#FAD4CC]',
    'bg-[#F2F9E8] text-[#4F7D18] border-[#D6EBB8]',
    'bg-slate-100 text-slate-700 border-slate-200',
    'bg-amber-50 text-amber-700 border-amber-200',
    'bg-sky-50 text-sky-700 border-sky-200',
    'bg-stone-100 text-stone-700 border-stone-200',
  ];
  let hash = 0;
  for (let i = 0; i < account.length; i += 1) {
    hash = (hash * 31 + account.charCodeAt(i)) % tones.length;
  }
  return tones[hash];
}

export function generateStrongPassword(length = 14): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%*_-+';
  const all = upper + lower + digits + symbols;

  const pick = (charset: string) => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return charset[arr[0] % charset.length];
  };

  const required = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  const rest: string[] = [];
  for (let i = required.length; i < length; i += 1) {
    rest.push(pick(all));
  }
  const combined = [...required, ...rest];
  for (let i = combined.length - 1; i > 0; i -= 1) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    const j = arr[0] % (i + 1);
    [combined[i], combined[j]] = [combined[j], combined[i]];
  }
  return combined.join('');
}

export function getPasswordStrength(password: string): {
  score: number;
  label: string;
  color: string;
} {
  if (!password) return { score: 0, label: '', color: 'bg-slate-200' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 2) return { score: 1, label: 'Lemah', color: 'bg-[#E83E1C]' };
  if (score === 3) return { score: 2, label: 'Cukup', color: 'bg-amber-500' };
  if (score === 4) return { score: 3, label: 'Kuat', color: 'bg-[#8AC53F]' };
  return { score: 4, label: 'Sangat Kuat', color: 'bg-[#5A8D1E]' };
}

export function formatRelativeTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      return true;
    } catch {
      return false;
    }
  }
}

export const QUOTA_PRESETS: Array<{ label: string; value: QuotaValue }> = [
  { label: '1 GB', value: 1024 },
  { label: '2 GB', value: 2048 },
  { label: '5 GB', value: 5120 },
  { label: '10 GB', value: 10240 },
  { label: '20 GB', value: 20480 },
  { label: 'Unlimited', value: 'unlimited' },
];
