import { useEffect, useState, type FormEvent } from 'react';
import {
  X,
  ExternalLink,
  Copy,
  Wand2,
  Eye,
  EyeOff,
  Plus,
  PauseCircle,
  PlayCircle,
  Trash2,
  AlertCircle,
  Save,
} from 'lucide-react';
import type { MailAccount, QuotaValue, UpdateAccountPayload } from '../types';
import {
  calcPercent,
  formatSize,
  generateStrongPassword,
  getAvatarTone,
  getInitials,
  getPasswordStrength,
  getStorageBarColor,
  QUOTA_PRESETS,
} from '../utils/format';

interface EditAccountDrawerProps {
  account: MailAccount | null;
  onClose: () => void;
  onSave: (domain: string, accountName: string, payload: UpdateAccountPayload) => Promise<void>;
  onOpenWebmail: (account: MailAccount) => void;
  onToggleSuspend: (account: MailAccount) => void;
  onDelete: (account: MailAccount) => void;
  onCopy: (text: string, label: string) => void;
}

export function EditAccountDrawer({
  account,
  onClose,
  onSave,
  onOpenWebmail,
  onToggleSuspend,
  onDelete,
  onCopy,
}: EditAccountDrawerProps) {
  const [quotaMb, setQuotaMb] = useState<QuotaValue>(2048);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [aliases, setAliases] = useState<string[]>([]);
  const [aliasInput, setAliasInput] = useState('');
  const [forwards, setForwards] = useState<string[]>([]);
  const [forwardInput, setForwardInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (account) {
      setQuotaMb(account.quotaMb);
      setPassword('');
      setShowPassword(false);
      setAliases([...account.aliases]);
      setAliasInput('');
      setForwards([...account.forwards]);
      setForwardInput('');
      setError('');
    }
  }, [account]);

  if (!account) return null;

  const isMitra = account.role === 'mitra';
  const pct = calcPercent(account.diskUsedMb, quotaMb);
  const strength = getPasswordStrength(password);

  function addAlias() {
    const clean = aliasInput.trim().toLowerCase().split('@')[0];
    if (!clean) return;
    if (!/^[a-z0-9._-]+$/.test(clean)) {
      setError('Alias hanya boleh berisi huruf kecil, angka, titik, strip, atau garis bawah.');
      return;
    }
    if (!aliases.includes(clean)) {
      setAliases((prev) => [...prev, clean]);
    }
    setAliasInput('');
    setError('');
  }

  function addForward() {
    const clean = forwardInput.trim().toLowerCase();
    if (!clean) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError('Format email forwarding tidak valid.');
      return;
    }
    if (!forwards.includes(clean)) {
      setForwards((prev) => [...prev, clean]);
    }
    setForwardInput('');
    setError('');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!account) return;
    setError('');

    if (password && password.length < 8) {
      setError('Password baru minimal 8 karakter.');
      return;
    }

    setSaving(true);
    try {
      await onSave(account.domain, account.account, {
        ...(password ? { password } : {}),
        quotaMb,
        aliases,
        forwards,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan perubahan.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#1E1C1C]/40 backdrop-blur-[2px] animate-fade-in"
        onClick={onClose}
      />

      <aside className="relative z-10 w-full sm:max-w-[460px] h-full bg-white border-l border-[#E7E9EE] shadow-2xl flex flex-col animate-slide-in-right">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#F1F3F6] shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-11 h-11 rounded-xl border text-sm font-bold flex items-center justify-center shrink-0 ${getAvatarTone(
                  `${account.domain}:${account.account}`
                )}`}
              >
                {getInitials(account.account)}
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-[#1E1C1C] truncate">{account.email}</h2>
                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                      isMitra
                        ? 'bg-sky-50 border-sky-200 text-sky-700'
                        : 'bg-[#FEF2EF] border-[#FAD4CC] text-[#E83E1C]'
                    }`}
                  >
                    {account.domainLabel}
                  </span>
                  {account.suspended ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF2EF] text-[#E83E1C] text-[10px] font-semibold">
                      Ditangguhkan
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F2F9E8] text-[#4F7D18] text-[10px] font-semibold">
                      Aktif
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onCopy(account.email, 'Alamat email')}
                    className="text-[11px] font-medium text-slate-400 hover:text-[#E83E1C] inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    Salin
                  </button>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              aria-label="Tutup panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Storage preview + quick webmail button */}
          <div className="mt-4 p-3.5 rounded-xl bg-[#F6F7F9] border border-[#EAECEF] space-y-2.5">
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="text-slate-500">Pemakaian Saat Ini</span>
              <span className="font-semibold text-[#1E1C1C]">
                {formatSize(account.diskUsedMb)} / {formatSize(quotaMb)}
              </span>
            </div>
            <div className="w-full h-2 bg-white rounded-full overflow-hidden border border-[#E7E9EE]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  quotaMb === 'unlimited' ? 'bg-[#8AC53F]/70' : getStorageBarColor(pct)
                }`}
                style={{
                  width: `${
                    quotaMb === 'unlimited'
                      ? 20
                      : Math.max(account.diskUsedMb > 0 ? 2 : 0, pct)
                  }%`,
                }}
              />
            </div>
            <button
              type="button"
              onClick={() => onOpenWebmail(account)}
              className="w-full h-9 mt-1 rounded-lg bg-[#E83E1C] hover:bg-[#CF3313] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Kunjungi Webmail ({account.domainLabel})
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            {error && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FEF2EF] border border-[#FAD4CC] text-xs text-[#B92D11]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Section 1: Quota */}
            <section>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                1. Ubah Kapasitas (Kuota)
              </h3>
              <div className="grid grid-cols-3 gap-2 mb-3">
                {QUOTA_PRESETS.map((preset) => {
                  const active = quotaMb === preset.value;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setQuotaMb(preset.value)}
                      className={`h-9 rounded-lg text-xs font-semibold border transition-all ${
                        active
                          ? 'bg-[#FEF2EF] border-[#E83E1C] text-[#E83E1C]'
                          : 'bg-white border-[#DCE0E8] text-slate-600 hover:bg-[#F6F7F9]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              {quotaMb !== 'unlimited' && (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={quotaMb}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val) && val > 0) setQuotaMb(Math.round(val));
                    }}
                    className="w-32 h-9 px-3 rounded-lg border border-[#DCE0E8] text-xs font-semibold tabular-nums focus:outline-none focus:border-[#E83E1C]"
                  />
                  <span className="text-xs text-slate-500">
                    MB ({(quotaMb / 1024).toFixed(2)} GB)
                  </span>
                </div>
              )}
            </section>

            {/* Section 2: Password */}
            <section className="pt-5 border-t border-[#F1F3F6]">
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  2. Ganti Password
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setPassword(generateStrongPassword(14));
                    setShowPassword(true);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#E83E1C] hover:text-[#CF3313]"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Generate
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Kosongkan jika tidak ingin mengubah"
                  className="w-full h-10 pl-3.5 pr-20 rounded-xl border border-[#DCE0E8] text-sm font-mono placeholder:font-sans placeholder:text-xs placeholder:text-slate-400 focus:outline-none focus:border-[#E83E1C] focus:ring-3 focus:ring-[#E83E1C]/12 transition-all"
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                  {password && (
                    <button
                      type="button"
                      onClick={() => onCopy(password, 'Password baru')}
                      className="p-1.5 rounded-md text-slate-400 hover:text-[#E83E1C]"
                      title="Salin password"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="p-1.5 rounded-md text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              {password && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex-1 grid grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((lvl) => (
                      <div
                        key={lvl}
                        className={`h-1 rounded-full ${
                          lvl <= strength.score ? strength.color : 'bg-[#EFF1F5]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">{strength.label}</span>
                </div>
              )}
            </section>

            {/* Section 3: Aliases & Forwarding */}
            <section className="pt-5 border-t border-[#F1F3F6] space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                3. Alias &amp; Penerusan (Forwarding)
              </h3>

              {/* Aliases */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Alias Email
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={aliasInput}
                    onChange={(e) => setAliasInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addAlias();
                      }
                    }}
                    placeholder={`misal: info (tanpa @${account.domain})`}
                    className="flex-1 h-9 px-3 rounded-lg border border-[#DCE0E8] text-xs focus:outline-none focus:border-[#E83E1C]"
                  />
                  <button
                    type="button"
                    onClick={addAlias}
                    className="px-3 h-9 rounded-lg bg-[#F6F7F9] hover:bg-[#ECEEF2] border border-[#DCE0E8] text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah
                  </button>
                </div>
                {aliases.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {aliases.map((al) => (
                      <span
                        key={al}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-xs font-medium text-slate-700"
                      >
                        {al}@{account.domain}
                        <button
                          type="button"
                          onClick={() => setAliases((prev) => prev.filter((item) => item !== al))}
                          className="text-slate-400 hover:text-[#E83E1C]"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Forwards */}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  Teruskan Salinan Ke
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={forwardInput}
                    onChange={(e) => setForwardInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addForward();
                      }
                    }}
                    placeholder="email@tujuan.com"
                    className="flex-1 h-9 px-3 rounded-lg border border-[#DCE0E8] text-xs focus:outline-none focus:border-[#E83E1C]"
                  />
                  <button
                    type="button"
                    onClick={addForward}
                    className="px-3 h-9 rounded-lg bg-[#F6F7F9] hover:bg-[#ECEEF2] border border-[#DCE0E8] text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah
                  </button>
                </div>
                {forwards.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {forwards.map((fw) => (
                      <span
                        key={fw}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 text-xs font-medium text-sky-700"
                      >
                        {fw}
                        <button
                          type="button"
                          onClick={() => setForwards((prev) => prev.filter((item) => item !== fw))}
                          className="text-sky-400 hover:text-[#E83E1C]"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Section 4: Danger / Status controls */}
            <section className="pt-5 border-t border-[#F1F3F6]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                4. Kontrol Status Akun
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onToggleSuspend(account);
                    onClose();
                  }}
                  className={`h-10 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    account.suspended
                      ? 'bg-[#F2F9E8] border-[#D6EBB8] text-[#4F7D18] hover:bg-[#E7F4D5]'
                      : 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
                  }`}
                >
                  {account.suspended ? (
                    <>
                      <PlayCircle className="w-4 h-4" />
                      Aktifkan Akun
                    </>
                  ) : (
                    <>
                      <PauseCircle className="w-4 h-4" />
                      Tangguhkan
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDelete(account);
                    onClose();
                  }}
                  className="h-10 rounded-xl border border-[#FAD4CC] bg-[#FEF2EF] hover:bg-[#E83E1C] text-[#E83E1C] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Hapus Akun
                </button>
              </div>
            </section>
          </div>

          {/* Sticky footer */}
          <div className="px-6 py-4 bg-[#FAFBFC] border-t border-[#F1F3F6] flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 h-10 rounded-xl border border-[#DCE0E8] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 h-10 rounded-xl bg-[#1E1C1C] hover:bg-[#E83E1C] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-60"
            >
              {saving ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Simpan Perubahan
                </>
              )}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
