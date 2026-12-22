import { Mail, Server, ExternalLink, LogOut, X } from 'lucide-react';
import type { DomainConfig, NavTab } from '../types';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  domains: DomainConfig[];
  domain: string;
  webmailUrl: string;
  demoMode: boolean;
  adminUsername: string;
  accountCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
}

export function Sidebar({
  activeTab,
  onSelectTab,
  domains,
  domain,
  webmailUrl,
  demoMode,
  adminUsername,
  accountCount,
  mobileOpen,
  onCloseMobile,
  onLogout,
}: SidebarProps) {
  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: typeof Mail;
    badge?: number;
  }> = [
    { id: 'accounts', label: 'Akun Email', icon: Mail, badge: accountCount },
    { id: 'settings', label: 'Pengaturan IMAP / SMTP', icon: Server },
  ];

  const domainList: DomainConfig[] =
    domains.length > 0
      ? domains
      : [{ domain, label: 'Pegawai', role: 'pegawai', configured: true }];

  const content = (
    <div className="flex flex-col h-full bg-white border-r border-[#E7E9EE]">
      {/* Brand header */}
      <div className="px-5 pt-5 pb-4 border-b border-[#F1F3F6] flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            onSelectTab('accounts');
            onCloseMobile();
          }}
          className="text-left focus:outline-none"
        >
          <img
            src="/logo-pbh.png"
            alt="Purna Baja Harsco"
            className="h-8 w-auto object-contain"
          />
          <p className="text-[11px] font-medium text-slate-400 mt-1.5 tracking-wide uppercase">
            Mail Console
          </p>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label="Tutup menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Configured domains pill */}
      <div className="px-4 pt-4 pb-2">
        <div className="px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-[#EAECEF] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Domain Aktif
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                demoMode
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-[#F2F9E8] text-[#4F7D18]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  demoMode ? 'bg-amber-500' : 'bg-[#8AC53F]'
                }`}
              />
              {demoMode ? 'DEMO' : 'LIVE'}
            </span>
          </div>
          <div className="space-y-1.5">
            {domainList.map((d) => {
              const isMitra = d.role === 'mitra';
              const unconfigured = d.configured === false;
              return (
                <div
                  key={d.domain}
                  className="flex items-center justify-between gap-1.5"
                >
                  <p
                    className="text-[11px] font-semibold text-[#1E1C1C] truncate"
                    title={d.domain}
                  >
                    {d.domain}
                  </p>
                  <span
                    className={`shrink-0 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide ${
                      unconfigured
                        ? 'bg-amber-100 text-amber-700'
                        : isMitra
                          ? 'bg-sky-50 text-sky-700 border border-sky-200'
                          : 'bg-[#FEF2EF] text-[#E83E1C] border border-[#FAD4CC]'
                    }`}
                    title={
                      unconfigured
                        ? 'Belum ditambahkan di Mail Domain HestiaCP'
                        : d.label
                    }
                  >
                    {unconfigured ? 'Setup' : d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-3 space-y-1">
        <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Manajemen
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-[#FEF2EF] text-[#E83E1C]'
                  : 'text-slate-600 hover:bg-[#F6F7F9] hover:text-[#1E1C1C]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={`w-4 h-4 ${isActive ? 'text-[#E83E1C]' : 'text-slate-400'}`}
                />
                {item.label}
              </span>
              {typeof item.badge === 'number' && (
                <span
                  className={`text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-full ${
                    isActive
                      ? 'bg-white text-[#E83E1C] border border-[#FAD4CC]'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-4 mt-4 border-t border-[#F1F3F6]">
          <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Pintasan
          </p>
          <a
            href={webmailUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-[#F2F9E8] hover:text-[#4F7D18] transition-all group"
          >
            <span className="flex items-center gap-2.5">
              <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-[#5A8D1E]" />
              Webmail
            </span>
          </a>
        </div>
      </nav>

      {/* Footer user + logout */}
      <div className="p-3 border-t border-[#F1F3F6]">
        <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[#F9FAFB] border border-[#EFF1F5]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#1E1C1C] text-white text-xs font-bold flex items-center justify-center shrink-0">
              {adminUsername.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#1E1C1C] truncate">
                {adminUsername}
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                Administrator
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            title="Keluar"
            className="p-2 rounded-lg text-slate-400 hover:text-[#E83E1C] hover:bg-[#FEF2EF] transition-colors shrink-0"
            aria-label="Keluar"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 fixed inset-y-0 left-0 z-30">
        {content}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1E1C1C]/40 backdrop-blur-[2px] animate-fade-in"
            onClick={onCloseMobile}
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full z-10 shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
