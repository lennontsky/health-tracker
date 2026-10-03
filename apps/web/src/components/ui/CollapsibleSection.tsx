import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

type CollapsibleSectionProps = {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
};

export function CollapsibleSection({
  title,
  children,
  defaultOpen = false,
}: CollapsibleSectionProps) {
  return (
    <details
      className="group rounded-lg border border-slate-200 dark:border-slate-800"
      open={defaultOpen}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300">
        {title}
        <ChevronDown className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180 dark:text-slate-500" />
      </summary>
      <div className="space-y-3 border-t border-slate-100 p-3 dark:border-slate-800">{children}</div>
    </details>
  );
}
