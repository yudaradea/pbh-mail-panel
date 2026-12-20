import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-2 sm:px-0">
      {toasts.map((toast) => {
        const iconMap = {
          success: <CheckCircle2 className="w-5 h-5 text-[#5A8D1E] shrink-0 mt-0.5" />,
          error: <AlertCircle className="w-5 h-5 text-[#E83E1C] shrink-0 mt-0.5" />,
          info: <Info className="w-5 h-5 text-slate-600 shrink-0 mt-0.5" />,
        };
        const borderMap = {
          success: 'border-[#D6EBB8]',
          error: 'border-[#FAD4CC]',
          info: 'border-[#E7E9EE]',
        };

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto animate-fade-in-up bg-white border ${borderMap[toast.type]} shadow-[0_10px_30px_rgba(30,28,28,0.10)] rounded-xl p-3.5 flex items-start gap-3`}
          >
            {iconMap[toast.type]}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#1E1C1C] leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="text-slate-400 hover:text-slate-600 p-0.5 rounded-lg transition-colors"
              aria-label="Tutup notifikasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
