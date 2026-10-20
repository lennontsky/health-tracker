import React from 'react';
import type { RoutineSummary } from '@health-tracker/shared';
import { Sparkles, Clock, AlertCircle } from 'lucide-react';

interface RoutineBalanceBarProps {
  summary?: RoutineSummary;
  isLoading?: boolean;
}

export const RoutineBalanceBar: React.FC<RoutineBalanceBarProps> = ({ summary, isLoading }) => {
  if (isLoading || !summary) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 animate-pulse">
        <div className="h-5 w-48 bg-slate-200 dark:bg-slate-800 rounded mb-3" />
        <div className="h-4 w-full bg-slate-100 dark:bg-slate-800 rounded mb-4" />
        <div className="flex gap-2">
          <div className="h-6 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
          <div className="h-6 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
        </div>
      </div>
    );
  }

  const activeAreas = summary.areas.filter((a) => a.totalHours > 0);
  const isOverAllocated = summary.totalAllocatedHours > summary.totalWeekHours;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-indigo-500" />
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Balanço Semanal da Semana Ideal (168 Horas)
          </h3>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="font-medium text-slate-500 dark:text-slate-400">
            Alocado:{' '}
            <strong className="text-slate-800 dark:text-slate-100">
              {summary.totalAllocatedHours}h
            </strong>{' '}
            ({Math.min(100, Math.round((summary.totalAllocatedHours / 168) * 100))}%)
          </span>
          <span className="text-slate-300 dark:text-slate-700">•</span>
          <span
            className={`font-medium ${
              isOverAllocated
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            Livre: <strong>{summary.freeHours}h</strong> ({summary.freePercentage}%)
          </span>
        </div>
      </div>

      {/* Multi-segment Progress Bar */}
      <div className="h-4 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex shadow-inner">
        {activeAreas.map((area) => (
          <div
            key={area.area}
            title={`${area.label}: ${area.totalHours}h (${area.percentage}%)`}
            style={{
              width: `${area.percentage}%`,
              backgroundColor: area.color,
            }}
            className="h-full transition-all duration-300 relative group cursor-pointer hover:opacity-90"
          />
        ))}

        {!isOverAllocated && summary.freePercentage > 0 && (
          <div
            title={`Tempo Livre: ${summary.freeHours}h (${summary.freePercentage}%)`}
            style={{ width: `${summary.freePercentage}%` }}
            className="h-full bg-slate-200 dark:bg-slate-700/60 transition-all duration-300"
          />
        )}
      </div>

      {isOverAllocated && (
        <div className="mt-2.5 flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-medium">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>A soma dos blocos ultrapassou 168h semanais. Ajuste os horários para evitar sobreposição excessiva.</span>
        </div>
      )}

      {/* Legend chips */}
      <div className="mt-3.5 flex flex-wrap gap-2 text-xs">
        {activeAreas.map((area) => (
          <div
            key={area.area}
            className="flex items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1 text-slate-700 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300"
          >
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: area.color }}
            />
            <span className="font-medium">
              {area.icon} {area.label}
            </span>
            <span className="text-slate-400 dark:text-slate-500 font-semibold">
              {area.totalHours}h
            </span>
          </div>
        ))}

        {!isOverAllocated && (
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1 text-slate-700 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300">
            <Sparkles className="h-3 w-3 text-emerald-500" />
            <span className="font-medium">Tempo Livre / Flexível</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              {summary.freeHours}h
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
