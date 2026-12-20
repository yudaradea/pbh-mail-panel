import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, User, ArrowRight, ShieldCheck, AlertCircle, Sparkles } from 'lucide-react';
import type { AuthInfo } from '../types';

interface LoginPageProps {
  authInfo: AuthInfo;
  onLogin: (username: string, password: string) => Promise<void>;
}

export function LoginPage({ authInfo, onLogin }: LoginPageProps) {
  const [username, setUsername] = useState(authInfo.demoMode ? 'admin' : '');
  const [password, setPassword] = useState(authInfo.demoMode ? 'pbh2026!' : '');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onLogin(username, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke dashboard.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col justify-between relative overflow-hidden">
      {/* Subtle geometric brand accent */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-1 bg-gradient-to-r from-[#E83E1C] via-[#1E1C1C] to-[#8AC53F]" />
      <div className="pointer-events-none fixed -top-40 -right-40 w-[480px] h-[480px] rounded-full bg-[#E83E1C]/[0.05] blur-3xl" />
      <div className="pointer-events-none fixed -bottom-40 -left-40 w-[420px] h-[420px] rounded-full bg-[#8AC53F]/[0.07] blur-3xl" />

      <div className="flex-1 flex items-center justify-center px-4 py-12 relative z-10">
        <div className="w-full max-w-[420px] animate-fade-in-up">
          {/* Logo Header */}
          <div className="flex flex-col items-center text-center mb-8">
            <img
              src="/logo-pbh.png"
              alt="Purna Baja Harsco"
              className="h-11 sm:h-12 w-auto object-contain mb-4"
            />
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#E7E9EE] text-xs font-medium text-slate-600 shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-[#8AC53F]" />
              <span>Mail Management Console</span>
              <span className="text-slate-300">•</span>
              <span className="text-[#1E1C1C] font-semibold">{authInfo.domain}</span>
            </div>
          </div>

          {/* Login Card */}
          <div className="bg-white border border-[#E7E9EE] rounded-2xl shadow-[0_12px_40px_rgba(30,28,28,0.06)] p-7 sm:p-8">
            <div className="mb-6">
              <h1 className="text-xl font-bold text-[#1E1C1C] tracking-tight">
                Masuk ke Panel Email
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Kelola akun email perusahaan, kapasitas penyimpanan, dan akses webmail.
              </p>
            </div>

            {authInfo.demoMode && (
              <div className="mb-5 flex items-start gap-2.5 p-3 rounded-xl bg-[#F2F9E8] border border-[#D6EBB8] text-xs text-[#3F6212]">
                <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-[#5A8D1E]" />
                <div>
                  <span className="font-semibold">Mode Pratinjau Aktif.</span> Gunakan akun default{' '}
                  <code className="px-1.5 py-0.5 rounded bg-white/80 font-mono text-[11px] border border-[#D6EBB8]">
                    admin
                  </code>{' '}
                  /{' '}
                  <code className="px-1.5 py-0.5 rounded bg-white/80 font-mono text-[11px] border border-[#D6EBB8]">
                    pbh2026!
                  </code>{' '}
                  untuk mencoba seluruh fitur dashboard.
                </div>
              </div>
            )}

            {error && (
              <div className="mb-5 flex items-start gap-2.5 p-3 rounded-xl bg-[#FEF2EF] border border-[#FAD4CC] text-xs text-[#B92D11]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-username" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Username Admin
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-username"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="admin"
                    className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#DCE0E8] bg-white text-sm text-[#1E1C1C] placeholder:text-slate-400 focus:outline-none focus:border-[#E83E1C] focus:ring-3 focus:ring-[#E83E1C]/12 transition-all"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password admin"
                    className="w-full h-11 pl-10 pr-11 rounded-xl border border-[#DCE0E8] bg-white text-sm text-[#1E1C1C] placeholder:text-slate-400 focus:outline-none focus:border-[#E83E1C] focus:ring-3 focus:ring-[#E83E1C]/12 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-md transition-colors"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 mt-2 rounded-xl bg-[#E83E1C] hover:bg-[#CF3313] active:scale-[0.99] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm shadow-[#E83E1C]/20 transition-all disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Memverifikasi...
                  </>
                ) : (
                  <>
                    Masuk ke Dashboard
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-[#EFF1F5] flex items-center justify-between text-xs text-slate-500">
              <span>Ingin langsung baca email?</span>
              <a
                href={authInfo.webmailUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#E83E1C] hover:text-[#CF3313] transition-colors"
              >
                Buka Webmail →
              </a>
            </div>
          </div>
        </div>
      </div>

      <footer className="relative z-10 py-5 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} PT Purna Baja Harsco — Internal Mail Administration
      </footer>
    </div>
  );
}
