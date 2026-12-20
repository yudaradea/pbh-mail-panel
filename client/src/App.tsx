import { useCallback, useEffect, useState } from 'react';
import { Menu, Plus, Sparkles, AlertCircle, RefreshCw } from 'lucide-react';
import { api } from './api';
import type {
  AuthInfo,
  CreateAccountPayload,
  MailAccount,
  NavTab,
  OverviewData,
  ToastMessage,
  UpdateAccountPayload,
} from './types';
import { copyText } from './utils/format';
import { LoginPage } from './components/LoginPage';
import { Sidebar } from './components/Sidebar';
import { StorageOverview } from './components/StorageOverview';
import { AccountTable } from './components/AccountTable';
import { CreateAccountModal } from './components/CreateAccountModal';
import { EditAccountDrawer } from './components/EditAccountDrawer';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { ConnectionSettings } from './components/ConnectionSettings';
import { ToastContainer } from './components/ToastContainer';

export default function App() {
  const [authInfo, setAuthInfo] = useState<AuthInfo | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [overviewError, setOverviewError] = useState('');
  const [refreshingStorage, setRefreshingStorage] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('accounts');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<MailAccount | null>(null);
  const [deletingAccount, setDeletingAccount] = useState<MailAccount | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [busyAccount, setBusyAccount] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleCopy = useCallback(
    async (text: string, label: string) => {
      const ok = await copyText(text);
      if (ok) {
        pushToast('info', `${label} disalin`, text);
      } else {
        pushToast('error', `Gagal menyalin ${label.toLowerCase()}`);
      }
    },
    [pushToast]
  );

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    setOverviewError('');
    try {
      const data = await api.getOverview();
      setOverview(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat data akun email.';
      setOverviewError(msg);
      if (msg.toLowerCase().includes('sesi berakhir')) {
        setAuthInfo((prev) => (prev ? { ...prev, authenticated: false } : prev));
      }
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    api
      .getMe()
      .then((info) => {
        if (!mounted) return;
        setAuthInfo(info);
        if (info.authenticated) {
          void loadOverview();
        }
      })
      .catch(() => {
        if (!mounted) return;
        setAuthInfo({
          authenticated: false,
          demoMode: true,
          domain: 'purnabajaharsco.co.id',
          webmailUrl: 'https://webmail.purnabajaharsco.co.id',
          mailHost: 'mail.purnabajaharsco.co.id',
          hestiaUser: 'adminPBH',
        });
      })
      .finally(() => {
        if (mounted) setAuthChecking(false);
      });

    return () => {
      mounted = false;
    };
  }, [loadOverview]);

  async function handleLogin(username: string, password: string) {
    const info = await api.login(username, password);
    setAuthInfo(info);
    await loadOverview();
    pushToast('success', 'Berhasil masuk', `Selamat datang di Mail Console ${info.domain}`);
  }

  async function handleLogout() {
    try {
      await api.logout();
    } finally {
      setOverview(null);
      setEditingAccount(null);
      setAuthInfo((prev) => (prev ? { ...prev, authenticated: false } : prev));
    }
  }

  async function handleCreateAccount(payload: CreateAccountPayload) {
    const updated = await api.createAccount(payload);
    setOverview(updated);
    pushToast(
      'success',
      'Akun email berhasil dibuat',
      `${payload.account}@${updated.domain} siap digunakan.`
    );
  }

  async function handleUpdateAccount(accountName: string, payload: UpdateAccountPayload) {
    const updated = await api.updateAccount(accountName, payload);
    setOverview(updated);
    pushToast('success', 'Perubahan disimpan', `Pengaturan ${accountName}@${updated.domain} telah diperbarui.`);
  }

  async function handleToggleSuspend(acc: MailAccount) {
    setBusyAccount(acc.account);
    try {
      const updated = acc.suspended
        ? await api.unsuspendAccount(acc.account)
        : await api.suspendAccount(acc.account);
      setOverview(updated);
      pushToast(
        'success',
        acc.suspended ? 'Akun diaktifkan kembali' : 'Akun ditangguhkan',
        acc.email
      );
    } catch (err) {
      pushToast('error', 'Gagal mengubah status', err instanceof Error ? err.message : undefined);
    } finally {
      setBusyAccount(null);
    }
  }

  async function handleConfirmDelete(acc: MailAccount) {
    setDeletingBusy(true);
    try {
      const updated = await api.deleteAccount(acc.account);
      setOverview(updated);
      setDeletingAccount(null);
      pushToast('success', 'Akun email dihapus', `${acc.email} telah dihapus dari server.`);
    } catch (err) {
      pushToast('error', 'Gagal menghapus akun', err instanceof Error ? err.message : undefined);
    } finally {
      setDeletingBusy(false);
    }
  }

  async function handleRefreshStorage() {
    setRefreshingStorage(true);
    try {
      const updated = await api.refreshStorage();
      setOverview(updated);
      pushToast('success', 'Data storage diperbarui', 'Angka pemakaian disk sudah disinkronkan.');
    } catch (err) {
      pushToast(
        'error',
        'Gagal menyegarkan storage',
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setRefreshingStorage(false);
    }
  }

  async function handleOpenWebmail(acc: MailAccount) {
    const url = overview?.webmailUrl || authInfo?.webmailUrl || 'https://webmail.purnabajaharsco.co.id';
    await copyText(acc.email);
    window.open(url, '_blank', 'noopener,noreferrer');
    pushToast('info', 'Membuka Webmail Roundcube', `Email ${acc.email} disalin ke clipboard — tinggal paste saat login.`);
  }

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex flex-col items-center justify-center gap-4">
        <img src="/logo-pbh.png" alt="Purna Baja Harsco" className="h-10 w-auto object-contain opacity-90" />
        <div className="w-6 h-6 border-2 border-slate-200 border-t-[#E83E1C] rounded-full animate-spin" />
      </div>
    );
  }

  if (!authInfo?.authenticated) {
    return (
      <>
        <LoginPage
          authInfo={
            authInfo || {
              authenticated: false,
              demoMode: true,
              domain: 'purnabajaharsco.co.id',
              webmailUrl: 'https://webmail.purnabajaharsco.co.id',
              mailHost: 'mail.purnabajaharsco.co.id',
              hestiaUser: 'adminPBH',
            }
          }
          onLogin={handleLogin}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        domain={overview?.domain || authInfo.domain}
        webmailUrl={overview?.webmailUrl || authInfo.webmailUrl}
        demoMode={overview?.demoMode ?? authInfo.demoMode}
        adminUsername={authInfo.username || 'admin'}
        accountCount={overview?.accounts.length ?? 0}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onLogout={handleLogout}
      />

      {/* Main Content */}
      <div className="flex-1 lg:pl-[264px] flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-20 bg-[#F6F7F9]/90 backdrop-blur-md border-b border-[#E7E9EE]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 -ml-2 rounded-xl text-slate-600 hover:bg-white border border-transparent hover:border-[#E7E9EE]"
                aria-label="Buka menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold text-[#1E1C1C] tracking-tight truncate">
                  {activeTab === 'accounts' ? 'Akun Email' : 'Pengaturan IMAP / SMTP'}
                </h1>
                <p className="text-[11px] sm:text-xs text-slate-500 truncate hidden sm:block">
                  {activeTab === 'accounts'
                    ? `Kelola mailbox, kapasitas penyimpanan, dan akses webmail untuk ${overview?.domain || authInfo.domain}`
                    : 'Detail konfigurasi untuk menghubungkan email ke aplikasi HP atau komputer'}
                </p>
              </div>
            </div>

            {activeTab === 'accounts' && (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="h-9 sm:h-10 px-3.5 sm:px-4 rounded-xl bg-[#E83E1C] hover:bg-[#CF3313] active:scale-[0.99] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm shadow-[#E83E1C]/20 transition-all shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Akun Email</span>
              </button>
            )}
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
          {/* Demo Mode indicator banner */}
          {(overview?.demoMode ?? authInfo.demoMode) && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-4 py-3 rounded-xl bg-[#F2F9E8] border border-[#D6EBB8] text-xs text-[#3F6212]">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#5A8D1E] shrink-0" />
                <span>
                  <strong>Mode Pratinjau (Demo):</strong> Data yang tampil saat ini adalah simulasi.
                  Hubungkan Access Key HestiaCP di <code className="font-mono">server/.env</code>{' '}
                  untuk mengelola email asli di VPS Biznet GIO.
                </span>
              </div>
            </div>
          )}

          {overviewError && (
            <div className="p-4 rounded-2xl bg-[#FEF2EF] border border-[#FAD4CC] flex items-center justify-between gap-3 text-xs text-[#B92D11]">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{overviewError}</span>
              </div>
              <button
                type="button"
                onClick={loadOverview}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#FAD4CC] font-semibold hover:bg-[#FEF2EF] shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Coba Lagi
              </button>
            </div>
          )}

          {loadingOverview && !overview ? (
            <div className="space-y-4 animate-pulse">
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                <div className="xl:col-span-6 h-44 bg-white border border-[#E7E9EE] rounded-2xl" />
                <div className="xl:col-span-3 h-44 bg-white border border-[#E7E9EE] rounded-2xl" />
                <div className="xl:col-span-3 h-44 bg-white border border-[#E7E9EE] rounded-2xl" />
              </div>
              <div className="h-80 bg-white border border-[#E7E9EE] rounded-2xl" />
            </div>
          ) : overview ? (
            activeTab === 'accounts' ? (
              <div className="space-y-5 animate-fade-in-up">
                <StorageOverview
                  data={overview}
                  refreshing={refreshingStorage}
                  onRefresh={handleRefreshStorage}
                  onCopy={handleCopy}
                />
                <AccountTable
                  accounts={overview.accounts}
                  webmailUrl={overview.webmailUrl}
                  onCreateNew={() => setCreateOpen(true)}
                  onEdit={(acc) => setEditingAccount(acc)}
                  onOpenWebmail={handleOpenWebmail}
                  onToggleSuspend={handleToggleSuspend}
                  onDelete={(acc) => setDeletingAccount(acc)}
                  onCopy={handleCopy}
                  busyAccount={busyAccount}
                />
              </div>
            ) : (
              <ConnectionSettings
                domain={overview.domain}
                mailHost={overview.mailHost}
                webmailUrl={overview.webmailUrl}
                onCopy={handleCopy}
              />
            )
          ) : null}
        </main>

        <footer className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>© {new Date().getFullYear()} PT Purna Baja Harsco</span>
          <span>Powered by HestiaCP &amp; Roundcube Webmail</span>
        </footer>
      </div>

      {/* Modals & Drawers */}
      <CreateAccountModal
        open={createOpen}
        domain={overview?.domain || authInfo.domain}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreateAccount}
        onCopy={handleCopy}
      />

      <EditAccountDrawer
        account={editingAccount}
        domain={overview?.domain || authInfo.domain}
        onClose={() => setEditingAccount(null)}
        onSave={handleUpdateAccount}
        onOpenWebmail={handleOpenWebmail}
        onToggleSuspend={handleToggleSuspend}
        onDelete={(acc) => setDeletingAccount(acc)}
        onCopy={handleCopy}
      />

      <DeleteConfirmModal
        account={deletingAccount}
        deleting={deletingBusy}
        onCancel={() => setDeletingAccount(null)}
        onConfirm={handleConfirmDelete}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
