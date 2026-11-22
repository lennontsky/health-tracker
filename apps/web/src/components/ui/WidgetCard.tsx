import type { HTMLAttributes, ReactNode } from 'react';

export type WidgetCardProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  iconClassName?: string;
  headerAction?: ReactNode;
  bodyClassName?: string;
  children: ReactNode;
};

const DEFAULT_ICON_CLASS =
  'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400';

export function WidgetCard({
  title,
  subtitle,
  icon,
  iconClassName = DEFAULT_ICON_CLASS,
  headerAction,
  bodyClassName = '',
  className = '',
  children,
  ...props
}: WidgetCardProps) {
  return (
    <div
      className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 ${className}`.trim()}
      {...props}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {icon && (
            <div
              data-testid="widget-card-icon"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconClassName}`}
            >
              {icon}
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {headerAction && (
          <div
            data-testid="widget-card-action"
            className="flex shrink-0 items-center gap-2"
          >
            {headerAction}
          </div>
        )}
      </div>

      <div className={bodyClassName}>{children}</div>
    </div>
  );
}
