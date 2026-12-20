import { useMemo, useState } from 'react';
import {
  Search,
  ExternalLink,
  Settings2,
  Copy,
  PauseCircle,
  PlayCircle,
  Trash2,
  Plus,
  Mail,
  ArrowUpDown,
  CornerUpRight,
  AtSign,
} from 'lucide-react';
import type { MailAccount } from '../types';
import {
  calcPercent,
  formatSize,
  getAvatarTone,
  getInitials,
  getStorageBarColor,
} from '../utils/format';

type StatusFilter = 'all' | 'active' | 'suspended';
type SortOption = 'name' | 'used_desc' | 'quota_desc';

interface AccountTableProps {
  accounts: MailAccount[];
  webmailUrl: string;
  onCreateNew: () => void;
  onEdit: (account: MailAccount) => void;
  onOpenWebmail: (account: MailAccount) => void;
  onToggleSuspend: (account: MailAccount) => void;
  onDelete: (account: MailAccount) => void;
  onCopy: (text: string, label: string) => void;
  busyAccount: string | null;
}

export function AccountTable({
  accounts,
  webmailUrl,
  onCreateNew,
  onEdit,
  onOpenWebmail,
  onToggleSuspend,
  onDelete,
  onCopy,
  busyAccount,
}: AccountTableProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('name');

  const counts = useMemo(() => {
    const active = accounts.filter((a) => !a.suspended).length;
    return {
      all: accounts.length,
      active,
      suspended: accounts.length - active,
    };
  }, [accounts]);

  const filteredAccounts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = accounts.filter((acc) => {
      if (statusFilter === 'active' && acc.suspended) return false;
      if (statusFilter === 'suspended' && !acc.suspended) return false;
      if (!query) return true;
      return (
        acc.email.toLowerCase().includes(query) ||
        acc.account.toLowerCase().includes(query) ||
        acc.aliases.some((al) => al.toLowerCase().includes(query)) ||
        acc.forwards.some((fw) => fw.toLowerCase().includes(query))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'used_desc') return b.diskUsedMb - a.diskUsedMb;
      if (sortBy === 'quota_desc') {
        const qa = a.quotaMb === 'unlimited' ? Number.MAX_SAFE_INTEGER : a.quotaMb;
        const qb = b.quotaMb === 'unlimited' ? Number.MAX_SAFE_INTEGER : b.quotaMb;
        return qb - qa;
      }
      return a.account.localeCompare(b.account);
    });
  }, [accounts, search, statusFilter, sortBy]);

  return (
    <section className="bg-white border border-[#E7E9EE] rounded-2xl shadow-[0_1px_3px_rgba(30,28,28,0.03)] overflow-hidden">
      {/* Toolbar */}
      <div className="p-4 sm:p-5 border-b border-[#F1F3F6] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
        {/* Status tabs */}
        <div className="inline-flex items-center p-1 rounded-xl bg-[#F6F7F9] border border-[#EAECEF] self-start">
          {(
            [
              { id: 'all', label: 'Semua', count: counts.all },
              { id: 'active', label: 'Aktif', count: counts.active },
              { id: 'suspended', label: 'Ditangguhkan', count: counts.suspended },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  active
                    ? 'bg-white text-[#1E1C1C] shadow-xs'
                    : 'text-slate-500 hover:text-[#1E1C1C]'
                }`}
              >
                {tab.label}
                <span
                  className={`tabular-nums px-1.5 py-0.2 rounded-full text-[10px] ${
                    active ? 'bg-[#FEF2EF] text-[#E83E1C]' : 'bg-slate-200/70 text-slate-600'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search + sort */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari akun, alias, atau forward..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#DCE0E8] bg-white text-xs sm:text-sm text-[#1E1C1C] placeholder:text-slate-400 focus:outline-none focus:border-[#E83E1C] focus:ring-3 focus:ring-[#E83E1C]/10 transition-all"
            />
          </div>

          <div className="relative">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Urutkan akun"
              className="h-9 pl-8 pr-7 rounded-xl border border-[#DCE0E8] bg-white text-xs font-medium text-slate-700 focus:outline-none focus:border-[#E83E1C] focus:ring-3 focus:ring-[#E83E1C]/10 transition-all appearance-none w-full sm:w-auto"
            >
              <option value="name">Urutkan: Nama A–Z</option>
              <option value="used_desc">Terpakai Terbanyak</option>
              <option value="quota_desc">Kuota Terbesar</option>
            </select>
          </div>
        </div>
      </div>

      {/* Empty state */}
      {filteredAccounts.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#F6F7F9] border border-[#E7E9EE] flex items-center justify-center mx-auto mb-3">
            <Mail className="w-5 h-5 text-slate-400" />
          </div>
          <h3 className="text-sm font-semibold text-[#1E1C1C]">
            {accounts.length === 0 ? 'Belum ada akun email' : 'Akun tidak ditemukan'}
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
            {accounts.length === 0
              ? 'Buat akun email perusahaan pertama Anda untuk mulai mengirim dan menerima email.'
              : 'Coba ubah kata kunci pencarian atau filter status di atas.'}
          </p>
          {accounts.length === 0 && (
            <button
              type="button"
              onClick={onCreateNew}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E83E1C] hover:bg-[#CF3313] text-white text-xs font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" />
              Buat Akun Email
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAFBFC] border-b border-[#F1F3F6] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 pl-5 pr-3">Akun Email</th>
                  <th className="py-3 px-3 w-[230px]">Kapasitas Penyimpanan</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 pl-3 pr-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F6]">
                {filteredAccounts.map((acc) => {
                  const pct = calcPercent(acc.diskUsedMb, acc.quotaMb);
                  const isBusy = busyAccount === acc.account;
                  return (
                    <tr
                      key={acc.account}
                      className={`group transition-colors hover:bg-[#FAFBFD] ${
                        acc.suspended ? 'bg-slate-50/50' : ''
                      }`}
                    >
                      {/* Email & badges */}
                      <td className="py-3.5 pl-5 pr-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl border text-xs font-bold flex items-center justify-center shrink-0 ${getAvatarTone(
                              acc.account
                            )} ${acc.suspended ? 'opacity-60' : ''}`}
                          >
                            {getInitials(acc.account)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`text-sm font-semibold truncate ${
                                  acc.suspended ? 'text-slate-500' : 'text-[#1E1C1C]'
                                }`}
                              >
                                {acc.email}
                              </span>
                              <button
                                type="button"
                                onClick={() => onCopy(acc.email, 'Alamat email')}
                                className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded-md text-slate-400 hover:text-[#E83E1C] hover:bg-[#FEF2EF] transition-all"
                                title="Salin alamat email"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            {(acc.aliases.length > 0 || acc.forwards.length > 0) && (
                              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                {acc.aliases.length > 0 && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-medium">
                                    <AtSign className="w-2.5 h-2.5" />
                                    {acc.aliases.length} alias: {acc.aliases.slice(0, 2).join(', ')}
                                    {acc.aliases.length > 2 ? ` +${acc.aliases.length - 2}` : ''}
                                  </span>
                                )}
                                {acc.forwards.length > 0 && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 text-[10px] font-medium">
                                    <CornerUpRight className="w-2.5 h-2.5" />
                                    Forward: {acc.forwards.length}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Storage bar */}
                      <td className="py-3.5 px-3">
                        <div className="w-full max-w-[210px]">
                          <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                            <span className="font-semibold text-[#1E1C1C]">
                              {formatSize(acc.diskUsedMb)}
                            </span>
                            <span className="text-slate-400">
                              / {formatSize(acc.quotaMb)}
                            </span>
                          </div>
                          {acc.quotaMb === 'unlimited' ? (
                            <div className="w-full h-1.5 bg-[#EFF1F5] rounded-full overflow-hidden">
                              <div className="h-full w-1/5 bg-[#8AC53F]/60 rounded-full" />
                            </div>
                          ) : (
                            <div className="w-full h-1.5 bg-[#EFF1F5] rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${getStorageBarColor(
                                  pct
                                )}`}
                                style={{
                                  width: `${Math.max(acc.diskUsedMb > 0 ? 2 : 0, pct)}%`,
                                }}
                              />
                            </div>
                          )}
                          <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                            {acc.quotaMb === 'unlimited'
                              ? 'Tanpa batas kuota'
                              : `${pct.toFixed(1)}% · sisa ${formatSize(
                                  Math.max(0, acc.quotaMb - acc.diskUsedMb)
                                )}`}
                          </p>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-3">
                        {acc.suspended ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FEF2EF] border border-[#FAD4CC] text-[#E83E1C] text-xs font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#E83E1C]" />
                            Ditangguhkan
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F2F9E8] border border-[#D6EBB8] text-[#4F7D18] text-xs font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#8AC53F]" />
                            Aktif
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 pl-3 pr-5">
                        <div className="flex items-center justify-end gap-1.5">
                          <a
                            href={webmailUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => {
                              e.preventDefault();
                              onOpenWebmail(acc);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FEF2EF] hover:bg-[#E83E1C] text-[#E83E1C] hover:text-white border border-[#FAD4CC] hover:border-[#E83E1C] text-xs font-semibold transition-all"
                            title={`Salin ${acc.email} & buka Roundcube Webmail`}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Webmail
                          </a>

                          <button
                            type="button"
                            onClick={() => onEdit(acc)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#F6F7F9] text-slate-700 border border-[#DCE0E8] text-xs font-semibold transition-colors"
                          >
                            <Settings2 className="w-3.5 h-3.5 text-slate-500" />
                            Kelola
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onToggleSuspend(acc)}
                            title={acc.suspended ? 'Aktifkan kembali' : 'Tangguhkan akun'}
                            className={`p-1.5 rounded-lg border transition-colors disabled:opacity-50 ${
                              acc.suspended
                                ? 'border-[#D6EBB8] text-[#5A8D1E] hover:bg-[#F2F9E8]'
                                : 'border-transparent text-slate-400 hover:text-amber-600 hover:bg-amber-50'
                            }`}
                          >
                            {acc.suspended ? (
                              <PlayCircle className="w-4 h-4" />
                            ) : (
                              <PauseCircle className="w-4 h-4" />
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onDelete(acc)}
                            title="Hapus akun email"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#E83E1C] hover:bg-[#FEF2EF] transition-colors disabled:opacity-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-[#F1F3F6]">
            {filteredAccounts.map((acc) => {
              const pct = calcPercent(acc.diskUsedMb, acc.quotaMb);
              return (
                <div key={acc.account} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl border text-xs font-bold flex items-center justify-center shrink-0 ${getAvatarTone(
                          acc.account
                        )}`}
                      >
                        {getInitials(acc.account)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#1E1C1C] truncate">
                          {acc.email}
                        </p>
                        <div className="mt-1">
                          {acc.suspended ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF2EF] text-[#E83E1C] text-[10px] font-semibold">
                              Ditangguhkan
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F2F9E8] text-[#4F7D18] text-[10px] font-semibold">
                              Aktif
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onCopy(acc.email, 'Alamat email')}
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1 tabular-nums">
                      <span className="font-semibold text-[#1E1C1C]">
                        {formatSize(acc.diskUsedMb)}
                      </span>
                      <span className="text-slate-400">/ {formatSize(acc.quotaMb)}</span>
                    </div>
                    <div className="w-full h-1.5 bg-[#EFF1F5] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${getStorageBarColor(pct)}`}
                        style={{
                          width: `${
                            acc.quotaMb === 'unlimited'
                              ? 20
                              : Math.max(acc.diskUsedMb > 0 ? 2 : 0, pct)
                          }%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onOpenWebmail(acc)}
                      className="flex-1 h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#FEF2EF] text-[#E83E1C] border border-[#FAD4CC] text-xs font-semibold"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Webmail
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(acc)}
                      className="flex-1 h-9 inline-flex items-center justify-center gap-1.5 rounded-lg bg-white text-slate-700 border border-[#DCE0E8] text-xs font-semibold"
                    >
                      <Settings2 className="w-3.5 h-3.5" />
                      Kelola
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(acc)}
                      className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-400 border border-[#E7E9EE] hover:text-[#E83E1C]"
                      aria-label="Hapus"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
