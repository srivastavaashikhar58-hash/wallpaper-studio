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
        className={`toast ${toast.tone === 'error' ? 'is-error' : ''}`}
        role={toast.tone === 'error' ? 'alert' : 'status'}
      >
        {toast.tone === 'favorite' ? (
          <Heart
            size={15}
            fill="var(--accent-favorite)"
            color="var(--accent-favorite)"
            aria-hidden="true"
          />
        ) : toast.tone === 'error' ? (
          <AlertCircle size={15} strokeWidth={2} color="#ff8095" aria-hidden="true" />
        ) : (
          <Check size={15} strokeWidth={2.2} aria-hidden="true" />
        )}
        <span>{toast.text}</span>
      </div>
    </div>
  );
}
