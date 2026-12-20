import { Copy, ExternalLink, Shield, Smartphone, Laptop, Mail } from 'lucide-react';
import type { DomainConfig } from '../types';

interface ConnectionSettingsProps {
  domain: string;
  domains: DomainConfig[];
  mailHost: string;
  webmailUrl: string;
  onCopy: (text: string, label: string) => void;
}

interface SettingRowProps {
  label: string;
  value: string;
  onCopy: (text: string, label: string) => void;
}

function SettingRow({ label, value, onCopy }: SettingRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 border-b border-[#F1F3F6] last:border-b-0">
      <span className="text-xs text-slate-500">{label}</span>
      <div className="flex items-center gap-2 min-w-0">
        <code className="text-xs font-semibold text-[#1E1C1C] font-mono truncate">{value}</code>
        <button
          type="button"
          onClick={() => onCopy(value, label)}
          className="p-1 rounded-md text-slate-400 hover:text-[#E83E1C] hover:bg-[#FEF2EF] transition-colors shrink-0"
          title={`Salin ${label}`}
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function ConnectionSettings({
  domain,
  domains,
  mailHost,
  webmailUrl,
  onCopy,
}: ConnectionSettingsProps) {
  const mitraDomain = domains.find((d) => d.role === 'mitra')?.domain || `mitra.${domain}`;

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* Webmail banner */}
      <div className="bg-white border border-[#E7E9EE] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-[0_1px_3px_rgba(30,28,28,0.03)]">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FEF2EF] border border-[#FAD4CC] flex items-center justify-center shrink-0">
            <Mail className="w-6 h-6 text-[#E83E1C]" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#1E1C1C]">Webmail Browser (Roundcube)</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Login cukup pakai <strong>username saja</strong> (tanpa <code className="font-mono">@domain</code>) — pilih tab <strong>Pegawai</strong> atau <strong>Mitra</strong> di{' '}
              <span className="font-semibold text-[#1E1C1C]">
                {webmailUrl.replace(/^https?:\/\//, '')}
              </span>
            </p>
          </div>
        </div>
        <a
          href={webmailUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="h-10 px-5 rounded-xl bg-[#E83E1C] hover:bg-[#CF3313] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
        >
          <ExternalLink className="w-4 h-4" />
          Buka Webmail
        </a>
      </div>

      {/* Format Username notice */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-[#FAD4CC] rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#E83E1C]">
              Akun Pegawai
            </p>
            <code className="text-sm font-semibold text-[#1E1C1C] font-mono mt-0.5 block">
              nama@{domain}
            </code>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#FEF2EF] text-[#E83E1C] text-[11px] font-semibold">
            Internal
          </span>
        </div>

        <div className="bg-white border border-sky-200 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
              Akun Mitra
            </p>
            <code className="text-sm font-semibold text-[#1E1C1C] font-mono mt-0.5 block">
              nama@{mitraDomain}
            </code>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 text-[11px] font-semibold">
            Partner / Vendor
          </span>
        </div>
      </div>

      {/* IMAP / SMTP / POP3 cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E7E9EE] rounded-2xl p-5 shadow-[0_1px_3px_rgba(30,28,28,0.03)]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#1E1C1C]">IMAP (Disarankan)</h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F2F9E8] text-[#4F7D18] text-[10px] font-semibold">
              <Shield className="w-3 h-3" />
              SSL/TLS
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-3">
            Email tersinkronisasi penuh antara webmail, laptop, dan HP.
          </p>
          <div>
            <SettingRow label="Server" value={mailHost} onCopy={onCopy} />
            <SettingRow label="Port SSL/TLS" value="993" onCopy={onCopy} />
            <SettingRow label="Port STARTTLS" value="143" onCopy={onCopy} />
            <SettingRow label="Username" value="Email lengkap" onCopy={onCopy} />
          </div>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-2xl p-5 shadow-[0_1px_3px_rgba(30,28,28,0.03)]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#1E1C1C]">SMTP (Kirim Email)</h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F2F9E8] text-[#4F7D18] text-[10px] font-semibold">
              <Shield className="w-3 h-3" />
              SSL/TLS
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-3">
            Konfigurasi server keluar untuk mengirim email dari aplikasi.
          </p>
          <div>
            <SettingRow label="Server" value={mailHost} onCopy={onCopy} />
            <SettingRow label="Port SSL/TLS" value="465" onCopy={onCopy} />
            <SettingRow label="Port STARTTLS" value="587" onCopy={onCopy} />
            <SettingRow label="Autentikasi" value="Normal password" onCopy={onCopy} />
          </div>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-2xl p-5 shadow-[0_1px_3px_rgba(30,28,28,0.03)]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#1E1C1C]">POP3 (Opsional)</h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
              <Shield className="w-3 h-3" />
              SSL/TLS
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-3">
            Gunakan hanya jika ingin mengunduh salinan email ke 1 perangkat saja.
          </p>
          <div>
            <SettingRow label="Server" value={mailHost} onCopy={onCopy} />
            <SettingRow label="Port SSL/TLS" value="995" onCopy={onCopy} />
            <SettingRow label="Port Non-SSL" value="110" onCopy={onCopy} />
            <SettingRow label="Username" value="Email lengkap" onCopy={onCopy} />
          </div>
        </div>
      </div>

      {/* Quick setup tips */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E7E9EE] rounded-2xl p-5">
          <div className="flex items-center gap-2.5 mb-3">
            <Smartphone className="w-4 h-4 text-[#E83E1C]" />
            <h3 className="text-sm font-bold text-[#1E1C1C]">
              Panduan Android / iPhone (Gmail / Apple Mail)
            </h3>
          </div>
          <ol className="text-xs text-slate-600 space-y-2 list-decimal list-inside leading-relaxed">
            <li>Pilih <strong>Tambah Akun → Lainnya / IMAP</strong>.</li>
            <li>
              Masukkan email lengkap: <code className="font-mono">nama@{domain}</code> (Pegawai) atau{' '}
              <code className="font-mono">nama@{mitraDomain}</code> (Mitra).
            </li>
            <li>
              Isi Server Masuk &amp; Keluar dengan <code className="font-mono">{mailHost}</code>.
            </li>
            <li>
              Pilih keamanan <strong>SSL/TLS</strong> dengan port IMAP <strong>993</strong> &amp; SMTP{' '}
              <strong>465</strong>.
            </li>
          </ol>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-2xl p-5">
          <div className="flex items-center gap-2.5 mb-3">
            <Laptop className="w-4 h-4 text-[#5A8D1E]" />
            <h3 className="text-sm font-bold text-[#1E1C1C]">
              Panduan Microsoft Outlook / Thunderbird
            </h3>
          </div>
          <ol className="text-xs text-slate-600 space-y-2 list-decimal list-inside leading-relaxed">
            <li>
              Pilih <strong>File → Add Account → Manual Setup → IMAP</strong>.
            </li>
            <li>
              Incoming mail: <code className="font-mono">{mailHost}</code>, Port <strong>993</strong>,
              Encryption <strong>SSL/TLS</strong>.
            </li>
            <li>
              Outgoing mail: <code className="font-mono">{mailHost}</code>, Port <strong>465</strong>{' '}
              (SSL/TLS) atau <strong>587</strong> (STARTTLS).
            </li>
            <li>
              Centang opsi <em>Outgoing server requires authentication</em> dan gunakan alamat email lengkap sebagai username.
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
