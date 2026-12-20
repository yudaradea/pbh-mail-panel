import { AlertTriangle, Trash2, X } from 'lucide-react';
import type { MailAccount } from '../types';
import { formatSize } from '../utils/format';

interface DeleteConfirmModalProps {
  account: MailAccount | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: (account: MailAccount) => void;
}

export function DeleteConfirmModal({
  account,
  deleting,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  if (!account) return null;

  const isMitra = account.role === 'mitra';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#1E1C1C]/45 backdrop-blur-[2px] animate-fade-in"
        onClick={onCancel}
      />
      <div className="relative z-10 w-full max-w-md bg-white border border-[#E7E9EE] rounded-2xl shadow-2xl p-6 animate-fade-in-up">
        <div className="flex items-start justify-between gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#FEF2EF] border border-[#FAD4CC] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5 text-[#E83E1C]" />
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 mt-4">
          <h2 className="text-base font-bold text-[#1E1C1C]">Hapus Akun Email Permanen?</h2>
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${
              isMitra
                ? 'bg-sky-50 border-sky-200 text-sky-700'
                : 'bg-[#FEF2EF] border-[#FAD4CC] text-[#E83E1C]'
            }`}
          >
            {account.domainLabel}
          </span>
        </div>

        <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
          Akun <span className="font-semibold text-[#1E1C1C]">{account.email}</span> beserta seluruh
          isi emailnya ({formatSize(account.diskUsedMb)}) akan dihapus secara permanen dari server
          dan tidak dapat dikembalikan.
        </p>

        <div className="flex items-center justify-end gap-2.5 mt-6">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="px-4 h-10 rounded-xl border border-[#DCE0E8] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={() => onConfirm(account)}
            className="px-4 h-10 rounded-xl bg-[#E83E1C] hover:bg-[#CF3313] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
          >
            {deleting ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Menghapus...
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                Ya, Hapus Akun
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
