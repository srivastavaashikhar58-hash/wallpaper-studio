import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionIcon?: ReactNode;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionIcon,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="empty-state" role="status">
      <div className="empty-icon" aria-hidden="true">
        {icon}
      </div>
      <h2 className="empty-title">{title}</h2>
      <p className="empty-description">{description}</p>
      {actionLabel && onAction && (
        <button type="button" className="btn-primary" onClick={onAction} style={{ flex: 'none', paddingInline: '24px' }}>
          {actionIcon}
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}
