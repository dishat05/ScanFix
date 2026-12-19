import React from 'react';
import { Bell, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

export default function ToastStack({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-full max-w-sm px-4 sm:px-0 pointer-events-none no-print">
      {toasts.map((toast) => {
        const tone =
          toast.type === 'success'
            ? 'border-emerald-200 bg-white text-slate-900'
            : toast.type === 'warning'
              ? 'border-amber-200 bg-white text-slate-900'
              : toast.type === 'error'
                ? 'border-rose-200 bg-white text-slate-900'
                : 'border-slate-200 bg-white text-slate-900';

        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'warning' || toast.type === 'error'
              ? AlertTriangle
              : toast.type === 'alert'
                ? Bell
                : Info;

        const iconColor =
          toast.type === 'success'
            ? 'text-emerald-600'
            : toast.type === 'warning'
              ? 'text-amber-600'
              : toast.type === 'error'
                ? 'text-rose-600'
                : 'text-indigo-600';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto animate-slide-in flex items-start gap-3 rounded-xl border p-3.5 shadow-lg ${tone}`}
          >
            <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${iconColor}`} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
              {toast.message && (
                <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">{toast.message}</p>
              )}
            </div>
            <button
              onClick={() => onDismiss(toast.id)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
