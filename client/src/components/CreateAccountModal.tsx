import { useEffect, useState, type FormEvent } from 'react';
import {
  X,
  Eye,
  EyeOff,
  Wand2,
  Copy,
  ChevronDown,
  ChevronUp,
  Plus,
  AlertCircle,
  Building2,
  Handshake,
  AlertTriangle,
} from 'lucide-react';
import type { CreateAccountPayload, DomainConfig, QuotaValue } from '../types';
import {
  generateStrongPassword,
  getPasswordStrength,
  QUOTA_PRESETS,
} from '../utils/format';

interface CreateAccountModalProps {
  open: boolean;
  domains: DomainConfig[];
  initialDomain?: string;
  onClose: () => void;
  onSubmit: (payload: CreateAccountPayload) => Promise<void>;
  onCopy: (text: string, label: string) => void;
}

export function CreateAccountModal({
  open,
  domains,
  initialDomain,
  onClose,
  onSubmit,
  onCopy,
}: CreateAccountModalProps) {
  const defaultDomain = initialDomain || domains[0]?.domain || 'purnabajaharsco.co.id';
  const [selectedDomain, setSelectedDomain] = useState(defaultDomain);
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(true);
  const [quotaMb, setQuotaMb] = useState<QuotaValue>(2048);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [aliasInput, setAliasInput] = useState('');
  const [aliases, setAliases] = useState<string[]>([]);
  const [forwardInput, setForwardInput] = useState('');
  const [forwards, setForwards] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setSelectedDomain(initialDomain || domains[0]?.domain || 'purnabajaharsco.co.id');
    }
  }, [open, initialDomain, domains]);

  if (!open) return null;

  const activeCfg =
    domains.find((d) => d.domain === selectedDomain) ||
    domains[0] || {
      domain: selectedDomain,
      label: 'Pegawai',
      role: 'pegawai',
      configured: true,
    };

  const strength = getPasswordStrength(password);

  function resetAndClose() {
    setAccount('');
    setPassword('');
    setQuotaMb(2048);
    setShowAdvanced(false);
    setAliasInput('');
    setAliases([]);
    setForwardInput('');
    setForwards([]);
    setError('');
    onClose();
  }

  function handleGenerate() {
    const generated = generateStrongPassword(14);
    setPassword(generated);
    setShowPassword(true);
  }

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
    setError('');

    const cleanAccount = account.trim().toLowerCase().split('@')[0];
    if (!cleanAccount || !/^[a-z0-9._-]+$/.test(cleanAccount)) {
      setError('Nama akun hanya boleh berisi huruf kecil, angka, titik (.), garis bawah (_), atau strip (-).');
      return;
    }
    if (password.length < 8) {
      setError('Password minimal 8 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        domain: activeCfg.domain,
        account: cleanAccount,
        password,
        quotaMb,
        aliases,
        forwards,
      });
      resetAndClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat akun email.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#1E1C1C]/45 backdrop-blur-[2px] animate-fade-in"
        onClick={resetAndClose}
      />
      <div className="relative z-10 w-full max-w-lg bg-white border border-[#E7E9EE] rounded-2xl shadow-2xl overflow-hidden animate-fade-in-up max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#F1F3F6] flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-base font-bold text-[#1E1C1C]">Buat Akun Email Baru</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih tipe akun Pegawai atau Mitra · Otomatis aktif di Webmail Roundcube
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1">
          <div className="p-6 space-y-5">
            {error && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FEF2EF] border border-[#FAD4CC] text-xs text-[#B92D11]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Domain / Role selector: Pegawai vs Mitra */}
            {domains.length > 1 && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Tipe Akun Email
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {domains.map((cfg) => {
                    const active = cfg.domain === activeCfg.domain;
                    const isMitra = cfg.role === 'mitra';
                    const Icon = isMitra ? Handshake : Building2;
                    return (
                      <button
                        key={cfg.domain}
                        type="button"
                        onClick={() => setSelectedDomain(cfg.domain)}
                        className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 ${
                          active
                            ? isMitra
                              ? 'bg-sky-50 border-sky-400 ring-2 ring-sky-400/15'
                              : 'bg-[#FEF2EF] border-[#E83E1C] ring-2 ring-[#E83E1C]/15'
                            : 'bg-white border-[#DCE0E8] hover:bg-[#F6F7F9]'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            active
                              ? isMitra
                                ? 'bg-sky-600 text-white'
                                : 'bg-[#E83E1C] text-white'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-bold ${
                              active
                                ? isMitra
                                  ? 'text-sky-900'
                                  : 'text-[#1E1C1C]'
                                : 'text-slate-700'
                            }`}
                          >
                            {cfg.label}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate mt-0.5">
                            @{cfg.domain}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Warning if selected domain isn't configured in HestiaCP yet */}
            {activeCfg.configured === false && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <span>
                  Domain <strong>{activeCfg.domain}</strong> belum ditambahkan di menu{' '}
                  <strong>MAIL</strong> HestiaCP. Tambahkan dulu mail domain tersebut di HestiaCP
                  sebelum membuat akun {activeCfg.label}.
                </span>
              </div>
            )}

            {/* Account name */}
            <div>
              <label htmlFor="create-account" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Username Email
              </label>
              <div className="flex flex-col sm:flex-row sm:items-stretch rounded-xl border border-[#DCE0E8] focus-within:border-[#E83E1C] focus-within:ring-3 focus-within:ring-[#E83E1C]/12 transition-all overflow-hidden">
                <input
                  id="create-account"
                  type="text"
                  required
                  value={account}
                  onChange={(e) =>
                    setAccount(e.target.value.toLowerCase().replace(/\s+/g, '').split('@')[0])
                  }
                  placeholder={activeCfg.role === 'mitra' ? 'nama.mitra' : 'nama.pegawai'}
                  className="flex-1 min-w-0 h-10 px-3.5 text-sm text-[#1E1C1C] placeholder:text-slate-400 focus:outline-none"
                />
                <span className="inline-flex items-center px-3 py-2 sm:py-0 bg-[#F6F7F9] border-t sm:border-t-0 sm:border-l border-[#E7E9EE] text-xs font-semibold text-slate-500 select-none shrink-0">
                  @{activeCfg.domain}
                </span>
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="create-password" className="text-xs font-semibold text-slate-700">
                  Password
                </label>
                <button
                  type="button"
                  onClick={handleGenerate}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#E83E1C] hover:text-[#CF3313] transition-colors"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Generate Otomatis
                </button>
              </div>
              <div className="relative">
                <input
                  id="create-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="w-full h-10 pl-3.5 pr-20 rounded-xl border border-[#DCE0E8] text-sm font-mono text-[#1E1C1C] placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:border-[#E83E1C] focus:ring-3 focus:ring-[#E83E1C]/12 transition-all"
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                  {password && (
                    <button
                      type="button"
                      onClick={() => onCopy(password, 'Password')}
                      className="p-1.5 rounded-md text-slate-400 hover:text-[#E83E1C] hover:bg-[#FEF2EF] transition-colors"
                      title="Salin password"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="p-1.5 rounded-md text-slate-400 hover:text-slate-600 transition-colors"
                    aria-label="Tampilkan password"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              {password && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="flex-1 grid grid-cols-4 gap-1">
                    {[1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className={`h-1 rounded-full transition-colors ${
                          level <= strength.score ? strength.color : 'bg-[#EFF1F5]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">{strength.label}</span>
                </div>
              )}
            </div>

            {/* Quota */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Kapasitas Penyimpanan (Kuota)
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-2.5">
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
                    className="w-32 h-9 px-3 rounded-lg border border-[#DCE0E8] text-xs font-semibold tabular-nums text-[#1E1C1C] focus:outline-none focus:border-[#E83E1C]"
                  />
                  <span className="text-xs text-slate-500">
                    MB ({(quotaMb / 1024).toFixed(2)} GB — 1 GB = 1024 MB)
                  </span>
                </div>
              )}
            </div>

            {/* Advanced aliases & forwards */}
            <div className="border-t border-[#F1F3F6] pt-4">
              <button
                type="button"
                onClick={() => setShowAdvanced((prev) => !prev)}
                className="w-full flex items-center justify-between text-xs font-semibold text-slate-600 hover:text-[#1E1C1C] transition-colors"
              >
                <span>Opsi Lanjutan (Alias &amp; Forwarding)</span>
                {showAdvanced ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {showAdvanced && (
                <div className="mt-4 space-y-4">
                  {/* Aliases */}
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Alias Email (tanpa @{activeCfg.domain})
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
                        placeholder="misal: sales"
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
                            {al}@{activeCfg.domain}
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
                      Teruskan Salinan Ke (Forwarding)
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
                        placeholder="contoh@gmail.com"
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
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-[#FAFBFC] border-t border-[#F1F3F6] flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={resetAndClose}
              className="px-4 h-10 rounded-xl border border-[#DCE0E8] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || activeCfg.configured === false}
              className="px-5 h-10 rounded-xl bg-[#E83E1C] hover:bg-[#CF3313] text-white text-xs font-semibold inline-flex items-center gap-2 shadow-sm shadow-[#E83E1C]/20 transition-all disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Buat Akun {activeCfg.label}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
