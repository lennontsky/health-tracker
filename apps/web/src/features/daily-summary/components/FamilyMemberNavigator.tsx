import { ChevronLeft, ChevronRight, User } from 'lucide-react';
import type { SubjectType } from '@health-tracker/shared';

export type NavigatorSubject = {
  subjectId: string;
  subjectName: string;
  subjectType: SubjectType;
};

type FamilyMemberNavigatorProps = {
  subjects: NavigatorSubject[];
  activeIndex: number;
  onChange: (index: number) => void;
};

function SubjectIcon({ type }: { type: SubjectType }) {
  if (type === 'pet') return <span aria-hidden="true">🐾</span>;
  if (type === 'child') return <span aria-hidden="true">👶</span>;
  return <User className="h-3.5 w-3.5" aria-hidden="true" />;
}

/**
 * Navegação compacta e circular entre familiares: `< [Nome] >`.
 * Componente puro: o índice ativo é controlado pelo pai.
 */
export function FamilyMemberNavigator({ subjects, activeIndex, onChange }: FamilyMemberNavigatorProps) {
  if (subjects.length === 0) return null;

  const total = subjects.length;
  const safeIndex = Math.min(Math.max(activeIndex, 0), total - 1);
  const active = subjects[safeIndex];
  const canNavigate = total > 1;

  const goPrev = () => onChange((safeIndex - 1 + total) % total);
  const goNext = () => onChange((safeIndex + 1) % total);

  const arrowClass =
    'rounded-full p-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100';

  return (
    <div
      className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 dark:border-slate-800 dark:bg-slate-900/60"
      role="group"
      aria-label="Navegação entre familiares"
    >
      <button
        type="button"
        onClick={goPrev}
        disabled={!canNavigate}
        className={arrowClass}
        aria-label="Familiar anterior"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <div className="flex items-center gap-1.5 text-sm font-medium text-slate-800 dark:text-slate-100" aria-live="polite">
        <SubjectIcon type={active.subjectType} />
        <span data-testid="active-subject-name">{active.subjectName}</span>
        {canNavigate && (
          <span className="text-xs font-normal text-slate-400 dark:text-slate-500">
            ({safeIndex + 1}/{total})
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={goNext}
        disabled={!canNavigate}
        className={arrowClass}
        aria-label="Próximo familiar"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
