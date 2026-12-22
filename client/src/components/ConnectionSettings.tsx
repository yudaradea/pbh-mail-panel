import { useState } from 'react';
import {
  Copy,
  ExternalLink,
  Shield,
  Smartphone,
  Laptop,
  Mail,
  Building2,
  Handshake,
  Info,
} from 'lucide-react';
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
      <span className="text-xs text-slate-500 shrink-0">{label}</span>
      <div className="flex items-center gap-2 min-w-0">
        <code className="text-xs font-semibold text-[#1E1C1C] font-mono truncate">
          {value}
        </code>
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
  const mitraDomain =
    domains.find((d) => d.role === 'mitra')?.domain || `mitra.${domain}`;
  const profiles = [
    {
      role: 'pegawai' as const,
      label: 'Pegawai',
      badge: 'Internal',
      domain: domain,
      host: mailHost,
      exampleUser: `nama@${domain}`,
    },
    {
      role: 'mitra' as const,
      label: 'Mitra',
      badge: 'Partner / Vendor',
      domain: mitraDomain,
      host: `mail.${mitraDomain}`,
      exampleUser: `nama@${mitraDomain}`,
    },
  ];

  const [selectedRole, setSelectedRole] = useState<'pegawai' | 'mitra'>(
    'pegawai',
  );
  const activeProfile =
    profiles.find((p) => p.role === selectedRole) || profiles[0];
  const isMitra = activeProfile.role === 'mitra';

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* Webmail banner */}
      <div className="bg-white border border-[#E7E9EE] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-[0_1px_3px_rgba(30,28,28,0.03)]">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FEF2EF] border border-[#FAD4CC] flex items-center justify-center shrink-0">
            <Mail className="w-6 h-6 text-[#E83E1C]" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#1E1C1C]">
              Webmail Browser (Roundcube)
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              1 pintu login untuk Pegawai &amp; Mitra — cukup ketik{' '}
              <strong>username saja</strong> (tanpa{' '}
              <code className="font-mono">@domain</code>) di{' '}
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

      {/* Category Switcher: Pegawai vs Mitra */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Pilih Panduan Kategori Akun
          </h3>
          <span className="text-xs text-slate-500">
            Klik salah satu kartu untuk melihat pengaturan IMAP, SMTP &amp; POP3
            masing-masing
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {profiles.map((profile) => {
            const active = profile.role === selectedRole;
            const profileMitra = profile.role === 'mitra';
            const Icon = profileMitra ? Handshake : Building2;
            return (
              <button
                key={profile.role}
                type="button"
                onClick={() => setSelectedRole(profile.role)}
                className={`text-left bg-white rounded-2xl p-4 sm:p-5 border transition-all flex items-start justify-between gap-3 ${
                  active
                    ? profileMitra
                      ? 'border-sky-400 ring-3 ring-sky-400/12 shadow-[0_6px_20px_rgba(2,132,199,0.08)]'
                      : 'border-[#E83E1C] ring-3 ring-[#E83E1C]/12 shadow-[0_6px_20px_rgba(232,62,28,0.08)]'
                    : 'border-[#E7E9EE] hover:border-slate-300'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      profileMitra
                        ? active
                          ? 'bg-sky-600 text-white'
                          : 'bg-sky-50 text-sky-700'
                        : active
                          ? 'bg-[#E83E1C] text-white'
                          : 'bg-[#FEF2EF] text-[#E83E1C]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-bold uppercase tracking-wider ${
                          profileMitra ? 'text-sky-700' : 'text-[#E83E1C]'
                        }`}
                      >
                        Akun {profile.label}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          profileMitra
                            ? 'bg-sky-50 text-sky-700'
                            : 'bg-[#FEF2EF] text-[#E83E1C]'
                        }`}
                      >
                        {profile.badge}
                      </span>
                    </div>
                    <code className="text-sm font-semibold text-[#1E1C1C] font-mono mt-1 block truncate">
                      {profile.exampleUser}
                    </code>
                    <div className="flex items-center gap-1.5 mt-1.5 text-[11px] text-slate-500">
                      <span>Server:</span>
                      <code className="font-mono font-semibold text-slate-700 truncate">
                        {profile.host}
                      </code>
                    </div>
                  </div>
                </div>
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onCopy(profile.host, `Hostname ${profile.label}`);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.stopPropagation();
                      e.preventDefault();
                      onCopy(profile.host, `Hostname ${profile.label}`);
                    }
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-[#E83E1C] hover:bg-[#FEF2EF] transition-colors shrink-0"
                  title={`Salin ${profile.host}`}
                >
                  <Copy className="w-4 h-4" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* DNS / SSL reminder specifically when Mitra guide is selected */}
      {/* {isMitra && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
          <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong>Catatan DNS &amp; SSL untuk Hostname Mitra:</strong> Pastikan DNS record{' '}
            <code className="font-mono font-semibold">A</code> untuk{' '}
            <code className="font-mono font-semibold">mail.{mitraDomain}</code> dan{' '}
            <code className="font-mono font-semibold">webmail.{mitraDomain}</code> sudah diarahkan ke
            IP VPS Biznet GIO, lalu aktifkan <strong>SSL Let&apos;s Encrypt</strong> pada Mail Domain{' '}
            <code className="font-mono font-semibold">{mitraDomain}</code> di HestiaCP agar
            koneksi SSL/TLS Thunderbird &amp; HP berjalan mulus tanpa peringatan sertifikat.
          </div>
        </div>
      )} */}

      {/* IMAP / SMTP / POP3 cards for selected profile */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E7E9EE] rounded-2xl p-5 shadow-[0_1px_3px_rgba(30,28,28,0.03)]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#1E1C1C]">
              IMAP · {activeProfile.label}
            </h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F2F9E8] text-[#4F7D18] text-[10px] font-semibold">
              <Shield className="w-3 h-3" />
              SSL/TLS
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-3">
            Email tersinkronisasi penuh antara webmail, laptop, dan HP.
          </p>
          <div>
            <SettingRow
              label="Server"
              value={activeProfile.host}
              onCopy={onCopy}
            />
            <SettingRow label="Port SSL/TLS" value="993" onCopy={onCopy} />
            <SettingRow label="Port STARTTLS" value="143" onCopy={onCopy} />
            <SettingRow
              label="Username"
              value={activeProfile.exampleUser}
              onCopy={onCopy}
            />
          </div>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-2xl p-5 shadow-[0_1px_3px_rgba(30,28,28,0.03)]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#1E1C1C]">
              SMTP · {activeProfile.label}
            </h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F2F9E8] text-[#4F7D18] text-[10px] font-semibold">
              <Shield className="w-3 h-3" />
              SSL/TLS
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-3">
            Konfigurasi server keluar untuk mengirim email dari aplikasi.
          </p>
          <div>
            <SettingRow
              label="Server"
              value={activeProfile.host}
              onCopy={onCopy}
            />
            <SettingRow label="Port SSL/TLS" value="465" onCopy={onCopy} />
            <SettingRow label="Port STARTTLS" value="587" onCopy={onCopy} />
            <SettingRow
              label="Autentikasi"
              value="Normal password"
              onCopy={onCopy}
            />
          </div>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-2xl p-5 shadow-[0_1px_3px_rgba(30,28,28,0.03)]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#1E1C1C]">
              POP3 · {activeProfile.label}
            </h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
              <Shield className="w-3 h-3" />
              SSL/TLS
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-3">
            Gunakan hanya jika ingin mengunduh salinan email ke 1 perangkat
            saja.
          </p>
          <div>
            <SettingRow
              label="Server"
              value={activeProfile.host}
              onCopy={onCopy}
            />
            <SettingRow label="Port SSL/TLS" value="995" onCopy={onCopy} />
            <SettingRow label="Port Non-SSL" value="110" onCopy={onCopy} />
            <SettingRow
              label="Username"
              value={activeProfile.exampleUser}
              onCopy={onCopy}
            />
          </div>
        </div>
      </div>

      {/* Quick setup tips */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E7E9EE] rounded-2xl p-5">
          <div className="flex items-center gap-2.5 mb-3">
            <Smartphone className="w-4 h-4 text-[#E83E1C]" />
            <h3 className="text-sm font-bold text-[#1E1C1C]">
              Panduan Android / iPhone ({activeProfile.label})
            </h3>
          </div>
          <ol className="text-xs text-slate-600 space-y-2 list-decimal list-inside leading-relaxed">
            <li>
              Pilih <strong>Tambah Akun → Lainnya / IMAP</strong>.
            </li>
            <li>
              Masukkan email lengkap:{' '}
              <code className="font-mono font-semibold">
                {activeProfile.exampleUser}
              </code>{' '}
              beserta password.
            </li>
            <li>
              Isi Server Masuk &amp; Keluar dengan{' '}
              <code className="font-mono font-semibold">
                {activeProfile.host}
              </code>
              .
            </li>
            <li>
              Pilih keamanan <strong>SSL/TLS</strong> dengan port IMAP{' '}
              <strong>993</strong> &amp; SMTP <strong>465</strong>.
            </li>
          </ol>
        </div>

        <div className="bg-white border border-[#E7E9EE] rounded-2xl p-5">
          <div className="flex items-center gap-2.5 mb-3">
            <Laptop className="w-4 h-4 text-[#5A8D1E]" />
            <h3 className="text-sm font-bold text-[#1E1C1C]">
              Panduan Thunderbird / Outlook ({activeProfile.label})
            </h3>
          </div>
          <ol className="text-xs text-slate-600 space-y-2 list-decimal list-inside leading-relaxed">
            <li>
              Masukkan nama, alamat{' '}
              <code className="font-mono font-semibold">
                {activeProfile.exampleUser}
              </code>
              , dan password → pilih <strong>Configure manually</strong> jika
              auto-detect gagal.
            </li>
            <li>
              Incoming (IMAP):{' '}
              <code className="font-mono font-semibold">
                {activeProfile.host}
              </code>
              , Port <strong>993</strong>, Security <strong>SSL/TLS</strong>,
              Auth <strong>Normal password</strong>.
            </li>
            <li>
              Outgoing (SMTP):{' '}
              <code className="font-mono font-semibold">
                {activeProfile.host}
              </code>{' '}
              <em>
                (pastikan diawali <strong>mail.</strong>)
              </em>
              , Port <strong>465</strong> (SSL/TLS) atau <strong>587</strong>{' '}
              (STARTTLS).
            </li>
            <li>
              Username Incoming &amp; Outgoing wajib memakai alamat email
              lengkap:{' '}
              <code className="font-mono font-semibold">
                {activeProfile.exampleUser}
              </code>
              .
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
