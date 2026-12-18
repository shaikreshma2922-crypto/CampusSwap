import React from 'react';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function ToastBanner() {
  const { toast, dismissToast } = useApp();
  if (!toast) return null;

  const styles = {
    success: 'border-mint/30 bg-white text-charcoal shadow-elevated',
    error: 'border-rose-200 bg-white text-rose-800 shadow-elevated',
    info: 'border-skyaccent/30 bg-white text-navy shadow-elevated',
  };

  const icons = {
    success: <CheckCircle2 className="h-5 w-5 text-mint shrink-0" />,
    error: <AlertCircle className="h-5 w-5 text-rose-500 shrink-0" />,
    info: <Info className="h-5 w-5 text-skyaccent shrink-0" />,
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm animate-fade-in">
      <div
        role="status"
        className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 ${styles[toast.type] || styles.success}`}
      >
        {icons[toast.type] || icons.success}
        <p className="text-sm font-medium leading-snug">{toast.message}</p>
        <button
          type="button"
          onClick={dismissToast}
          className="ml-2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label="Close notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
