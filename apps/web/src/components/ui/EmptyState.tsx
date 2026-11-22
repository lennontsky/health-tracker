import type { HTMLAttributes, ReactNode } from 'react';
import { Button } from './Button';

export type EmptyStateProps = HTMLAttributes<HTMLDivElement> & {
  icon?: ReactNode;
  iconClassName?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
};

const DEFAULT_ICON_CLASS =
  'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400';

export function EmptyState({
  icon,
  iconClassName = DEFAULT_ICON_CLASS,
  title,
  description,
  action,
  actionLabel,
  onAction,
  className = '',
  ...props
}: EmptyStateProps) {
  return (
    <div
      className={`rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-8 text-center dark:border-slate-800 dark:bg-slate-900/40 ${className}`.trim()}
      {...props}
    >
      {icon && (
        <div
          data-testid="empty-state-icon"
          className={`mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full ${iconClassName}`}
        >
          {icon}
        </div>
      )}

      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
        {title}
      </h3>

      {description && (
        <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
          {description}
        </p>
      )}

      {(action || (actionLabel && onAction)) && (
        <div data-testid="empty-state-action" className="mt-4 flex justify-center">
          {action ?? (
            <Button type="button" variant="primary" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
