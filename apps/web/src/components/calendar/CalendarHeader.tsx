import { format, getISOWeek, startOfWeek, endOfWeek, isSameMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  LayoutGrid,
  Columns,
} from 'lucide-react';

type CalendarHeaderProps = {
  currentDate: Date;
  viewMode: 'month' | 'week';
  onViewModeChange: (mode: 'month' | 'week') => void;
  onNavigatePrev: () => void;
  onNavigateNext: () => void;
  onNavigateToday: () => void;
  onNewEvent: () => void;
};

export function CalendarHeader({
  currentDate,
  viewMode,
  onViewModeChange,
  onNavigatePrev,
  onNavigateNext,
  onNavigateToday,
  onNewEvent,
}: CalendarHeaderProps) {
  // Visão Mensal: Mês e ano formatados
  const monthTitle = format(currentDate, "MMMM 'de' yyyy", { locale: ptBR });
  const formattedMonthTitle = monthTitle.charAt(0).toUpperCase() + monthTitle.slice(1);

  // Visão Semanal: "Set. – out. 2026" + Badge "Semana X" (Imagem 2)
  const weekStart = startOfWeek(currentDate, { locale: ptBR });
  const weekEnd = endOfWeek(currentDate, { locale: ptBR });
  const weekNumber = getISOWeek(currentDate);

  const formatShortMonth = (d: Date) => {
    const m = format(d, 'MMM', { locale: ptBR }).replace(/\.$/, '');
    return m.charAt(0).toUpperCase() + m.slice(1) + '.';
  };

  let weekTitle = '';
  if (isSameMonth(weekStart, weekEnd)) {
    const m = format(currentDate, 'MMMM', { locale: ptBR });
    const capitalizedM = m.charAt(0).toUpperCase() + m.slice(1);
    weekTitle = `${capitalizedM} ${format(currentDate, 'yyyy')}`;
  } else {
    weekTitle = `${formatShortMonth(weekStart)} – ${formatShortMonth(weekEnd).toLowerCase()} ${format(weekEnd, 'yyyy')}`;
  }

  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      {/* Esquerda: Navegação com setas contendo o título do período e botão Hoje */}
      <div className="flex items-center gap-2.5">
        <div className="flex items-center rounded-lg border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={onNavigatePrev}
            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            title="Anterior"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          {viewMode === 'month' ? (
            <span className="px-3 text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
              {formattedMonthTitle}
            </span>
          ) : (
            <div className="flex items-center gap-2 px-3">
              <span className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                {weekTitle}
              </span>
              <span className="rounded-md bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                Semana {weekNumber}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onNavigateNext}
            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            title="Próximo"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onNavigateToday}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 shadow-sm transition-colors"
          title="Ir para hoje"
        >
          Hoje
        </button>
      </div>

      {/* Direita: Toggle Mês/Semana e Botão Novo Evento */}
      <div className="flex items-center gap-3">
        <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => onViewModeChange('month')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-all ${
              viewMode === 'month'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Mês</span>
          </button>

          <button
            type="button"
            onClick={() => onViewModeChange('week')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-all ${
              viewMode === 'week'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Columns className="h-3.5 w-3.5" />
            <span>Semana</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onNewEvent}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Novo Evento</span>
        </button>
      </div>
    </div>
  );
}
