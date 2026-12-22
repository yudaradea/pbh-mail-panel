import {
  HardDrive,
  RefreshCw,
  Users,
  Globe,
  Copy,
  ExternalLink,
} from 'lucide-react';
import type { OverviewData } from '../types';
import {
  formatSize,
  calcPercent,
  formatPercentLabel,
  getStorageBarColor,
  getStorageTextColor,
  formatRelativeTime,
} from '../utils/format';

interface StorageOverviewProps {
  data: OverviewData;
  refreshing: boolean;
  onRefresh: () => void;
  onCopy: (text: string, label: string) => void;
}

export function StorageOverview({
  data,
  refreshing,
  onRefresh,
  onCopy,
}: StorageOverviewProps) {
  const activeCount = data.accounts.filter((a) => !a.suspended).length;
  const suspendedCount = data.accounts.length - activeCount;

  const vpsUsedPct = calcPercent(data.vpsUsedMb, data.vpsQuotaMb);
  const vpsRemainingMb =
    typeof data.vpsQuotaMb === 'number'
      ? Math.max(0, data.vpsQuotaMb - data.vpsUsedMb)
      : null;

  const domainBreakdown = (data.domains || []).map((cfg) => ({
    ...cfg,
    count: data.accounts.filter((a) => a.domain === cfg.domain).length,
  }));

  return (
    <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4">
      {/* Main storage capacity card */}
      <div className="md:col-span-2 xl:col-span-6 bg-white border border-[#E7E9EE] rounded-2xl p-5 shadow-[0_1px_3px_rgba(30,28,28,0.03)] flex flex-col justify-between">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FEF2EF] border border-[#FAD4CC] flex items-center justify-center shrink-0">
              <HardDrive className="w-5 h-5 text-[#E83E1C]" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#1E1C1C]">
                Kapasitas Penyimpanan
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pemakaian email &amp; sistem · Update{' '}
                {formatRelativeTime(data.lastRefreshedAt)} WIB
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 bg-[#F6F7F9] hover:bg-[#ECEEF2] border border-[#E7E9EE] transition-colors disabled:opacity-60 shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#E83E1C]' : ''}`}
            />
            {refreshing ? 'Menyegarkan...' : 'Segarkan'}
          </button>
        </div>

        <div className="mt-5">
          <div className="flex items-baseline justify-between gap-2 mb-2">
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span className="text-2xl font-bold text-[#1E1C1C] tracking-tight">
                {formatSize(data.vpsUsedMb)}
              </span>
              <span className="text-sm font-medium text-slate-400">
                / {formatSize(data.vpsQuotaMb)}
              </span>
            </div>
            {typeof data.vpsQuotaMb === 'number' && (
              <span
                className={`text-xs font-bold tabular-nums ${getStorageTextColor(vpsUsedPct)}`}
              >
                {formatPercentLabel(data.vpsUsedMb, data.vpsQuotaMb)} terpakai
              </span>
            )}
          </div>

          <div className="w-full h-2.5 bg-[#EFF1F5] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${getStorageBarColor(vpsUsedPct)}`}
              style={{
                width: `${Math.max(data.vpsUsedMb > 0 ? 1.5 : 0, vpsUsedPct)}%`,
              }}
            />
          </div>

          <div className="grid grid-cols-3 gap-3 mt-4 pt-3.5 border-t border-[#F1F3F6] text-xs">
            <div>
              <p className="text-slate-400">Sisa Tersedia</p>
              <p className="font-semibold text-[#1E1C1C] tabular-nums mt-0.5">
                {vpsRemainingMb !== null
                  ? formatSize(vpsRemainingMb)
                  : 'Unlimited'}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Total Email</p>
              <p className="font-semibold text-[#1E1C1C] tabular-nums mt-0.5">
                {formatSize(data.mailDiskUsedMb)}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Kuota Teralokasi</p>
              <p className="font-semibold text-[#1E1C1C] tabular-nums mt-0.5">
                {formatSize(data.allocatedQuotaMb)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Account stats card with Pegawai / Mitra breakdown */}
      <div className="md:col-span-1 xl:col-span-3 bg-white border border-[#E7E9EE] rounded-2xl p-5 shadow-[0_1px_3px_rgba(30,28,28,0.03)] flex flex-col justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F2F9E8] border border-[#D6EBB8] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-[#5A8D1E]" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#1E1C1C]">
              Ringkasan Akun
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeCount} aktif · {suspendedCount} ditangguhkan
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-baseline gap-2 tabular-nums">
          <span className="text-3xl font-bold text-[#1E1C1C] tracking-tight">
            {data.accounts.length}
          </span>
          <span className="text-xs font-medium text-slate-400">
            total mailbox
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 mt-4 pt-3.5 border-t border-[#F1F3F6] text-xs">
          {domainBreakdown.length > 0 ? (
            domainBreakdown.map((item) => {
              const isMitra = item.role === 'mitra';
              return (
                <span
                  key={item.domain}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold tabular-nums border ${
                    isMitra
                      ? 'bg-sky-50 border-sky-200 text-sky-700'
                      : 'bg-[#FEF2EF] border-[#FAD4CC] text-[#E83E1C]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isMitra ? 'bg-sky-500' : 'bg-[#E83E1C]'
                    }`}
                  />
                  {item.label}: {item.count}
                </span>
              );
            })
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F2F9E8] text-[#4F7D18] font-semibold tabular-nums">
              <span className="w-1.5 h-1.5 rounded-full bg-[#8AC53F]" />
              {activeCount} Aktif
            </span>
          )}
        </div>
      </div>

      {/* Quick server endpoints card */}
      <div className="md:col-span-1 xl:col-span-3 bg-white border border-[#E7E9EE] rounded-2xl p-5 shadow-[0_1px_3px_rgba(30,28,28,0.03)] flex flex-col justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
            <Globe className="w-5 h-5 text-slate-700" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#1E1C1C]">
              Akses Cepat
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Webmail &amp; Mail Host
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F6F7F9] border border-[#ECEEF2]">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Webmail
              </p>
              <p className="text-xs font-semibold text-[#1E1C1C] truncate mt-0.5">
                {data.webmailUrl.replace(/^https?:\/\//, '')}
              </p>
            </div>
            <a
              href={data.webmailUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-lg bg-white border border-[#E7E9EE] text-[#E83E1C] hover:bg-[#FEF2EF] transition-colors shrink-0"
              title="Buka Webmail Roundcube"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F6F7F9] border border-[#ECEEF2]">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Server IMAP / SMTP
              </p>
              <p className="text-xs font-semibold text-[#1E1C1C] truncate mt-0.5">
                {data.mailHost}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onCopy(data.mailHost, 'Hostname mail server')}
              className="p-1.5 rounded-lg bg-white border border-[#E7E9EE] text-slate-600 hover:bg-slate-100 transition-colors shrink-0"
              title="Salin hostname"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
