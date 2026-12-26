import { AlertCircle, Check, Heart } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'default' | 'favorite' | 'error';
}

interface ToastProps {
  toast: ToastMessage | null;
}

export function Toast({ toast }: ToastProps) {
  if (!toast) return null;

  return (
    <div className="toast-container" aria-live="polite" aria-atomic="true">
      <div
        key={toast.id}
        className="toast"
        role={toast.tone === 'error' ? 'alert' : 'status'}
      >
        {toast.tone === 'favorite' ? (
          <Heart size={14} fill="currentColor" aria-hidden="true" />
        ) : toast.tone === 'error' ? (
          <AlertCircle size={14} strokeWidth={2} aria-hidden="true" />
        ) : (
          <Check size={14} strokeWidth={2.2} aria-hidden="true" />
        )}
        <span>{toast.text}</span>
      </div>
    </div>
  );
}
