import React, { useState } from 'react';
import {
  CycleLog,
  CyclePrediction,
  FLOW_METADATA,
  CRAMPS_METADATA,
} from '@health-tracker/shared';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CycleCalendarViewProps {
  logs: CycleLog[];
  prediction?: CyclePrediction | null;
  onSelectDate: (date: string, log?: CycleLog) => void;
}

const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const WEEK_DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export const CycleCalendarView: React.FC<CycleCalendarViewProps> = ({
  logs,
  prediction,
  onSelectDate,
}) => {
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth()); // 0-indexed

  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate(),
  ).padStart(2, '0')}`;

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  // Build calendar matrix
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  // Create a map of date string -> CycleLog for instant lookup
  const logsMap = new Map<string, CycleLog>();
  for (const log of logs) {
    logsMap.set(log.date, log);
  }

  const calendarDays: Array<{
    dayNumber: number;
    dateStr: string;
    isCurrentMonth: boolean;
  }> = [];

  // Trailing days from previous month
  const prevMonthLastDate = new Date(currentYear, currentMonth, 0).getDate();
  for (let i = firstDayOfMonth - 1; i >= 0; i--) {
    const day = prevMonthLastDate - i;
    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    const dateStr = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    calendarDays.push({ dayNumber: day, dateStr, isCurrentMonth: false });
  }

  // Days in current month
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    calendarDays.push({ dayNumber: day, dateStr, isCurrentMonth: true });
  }

  // Leading days from next month to complete 35 or 42 cells
  const remaining = (7 - (calendarDays.length % 7)) % 7;
  for (let day = 1; day <= remaining; day++) {
    const nextMonth = currentMonth === 11 ? 0 : currentMonth + 1;
    const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;
    const dateStr = `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    calendarDays.push({ dayNumber: day, dateStr, isCurrentMonth: false });
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
      {/* Month Navigation */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            {MONTH_NAMES[currentMonth]} {currentYear}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Clique em um dia para adicionar ou editar informações do ciclo
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="Mês anterior"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="Próximo mês"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Week Header */}
      <div className="grid grid-cols-7 gap-1 mb-2 text-center">
        {WEEK_DAYS.map((w, idx) => (
          <span
            key={w}
            className={`text-xs font-semibold uppercase tracking-wider py-1 ${
              idx === 0 || idx === 6
                ? 'text-rose-500/80 dark:text-rose-400/80'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            {w}
          </span>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {calendarDays.map((item) => {
          const log = logsMap.get(item.dateStr);
          const isToday = item.dateStr === todayStr;

          // Check if date is in predicted period range
          const isPredictedPeriod =
            prediction?.nextPeriodStartDate &&
            prediction?.nextPeriodEndDate &&
            item.dateStr >= prediction.nextPeriodStartDate &&
            item.dateStr <= prediction.nextPeriodEndDate;

          // Check if date is in predicted fertile window
          const isFertile =
            prediction?.fertileWindowStartDate &&
            prediction?.fertileWindowEndDate &&
            item.dateStr >= prediction.fertileWindowStartDate &&
            item.dateStr <= prediction.fertileWindowEndDate;

          const isOvulation = item.dateStr === prediction?.ovulationDate;

          const hasFlow = log && log.flow !== 'none';
          const flowMeta = log ? FLOW_METADATA[log.flow] : null;

          return (
            <button
              key={item.dateStr}
              type="button"
              onClick={() => onSelectDate(item.dateStr, log)}
              className={`relative min-h-[64px] sm:min-h-[76px] p-1.5 rounded-xl border flex flex-col justify-between text-left transition group ${
                !item.isCurrentMonth
                  ? 'opacity-30 border-transparent hover:opacity-75'
                  : hasFlow
                  ? 'border-rose-400 dark:border-rose-700 bg-rose-50/70 dark:bg-rose-950/40 shadow-xs'
                  : isPredictedPeriod
                  ? 'border-dashed border-rose-300 dark:border-rose-800 bg-rose-50/20 dark:bg-rose-950/10 hover:border-rose-400'
                  : isFertile
                  ? 'border-purple-200 dark:border-purple-900 bg-purple-50/30 dark:bg-purple-950/20 hover:border-purple-400'
                  : 'border-slate-100 dark:border-slate-800/80 bg-slate-50/40 dark:bg-slate-800/30 hover:bg-slate-100 dark:hover:bg-slate-800/70'
              } ${isToday ? 'ring-2 ring-rose-500' : ''}`}
            >
              {/* Day Header */}
              <div className="flex items-center justify-between w-full">
                <span
                  className={`text-xs font-semibold ${
                    isToday
                      ? 'bg-rose-600 text-white w-5 h-5 rounded-full flex items-center justify-center'
                      : hasFlow
                      ? 'text-rose-900 dark:text-rose-200'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {item.dayNumber}
                </span>

                {/* Status Indicator Icon */}
                {hasFlow ? (
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: flowMeta?.color }}
                    title={flowMeta?.label}
                  />
                ) : isOvulation ? (
                  <span className="text-[10px] text-purple-600 dark:text-purple-400" title="Dia Provável da Ovulação">
                    ✨
                  </span>
                ) : isPredictedPeriod ? (
                  <span className="text-[10px] text-rose-400" title="Previsão de Menstruação">
                    🩸
                  </span>
                ) : null}
              </div>

              {/* Day Details / Badges */}
              <div className="mt-1 flex flex-col gap-0.5">
                {hasFlow && (
                  <span className="text-[10px] font-medium text-rose-700 dark:text-rose-300 truncate">
                    {flowMeta?.label}
                  </span>
                )}
                {log?.cramps && log.cramps !== 'none' && (
                  <span className="text-[10px] text-amber-700 dark:text-amber-300">
                    {CRAMPS_METADATA[log.cramps].icon} cólica
                  </span>
                )}
                {isPredictedPeriod && !hasFlow && (
                  <span className="text-[9px] font-medium text-rose-500/80 dark:text-rose-400/80 italic">
                    Previsto
                  </span>
                )}
                {isFertile && !hasFlow && !isPredictedPeriod && (
                  <span className="text-[9px] font-medium text-purple-600 dark:text-purple-400">
                    Fértil
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Legenda Informativa */}
      <div className="flex flex-wrap items-center gap-4 mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
        <span className="font-semibold text-slate-700 dark:text-slate-300">Legenda:</span>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
          <span>Menstruação</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-pink-400" />
          <span>Escape (Spotting)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-md border border-dashed border-rose-400" />
          <span>Previsão Menstrual</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
          <span>Janela Fértil</span>
        </div>
      </div>
    </div>
  );
};
