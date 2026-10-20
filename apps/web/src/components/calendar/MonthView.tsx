import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isToday,
  isBefore,
  startOfDay,
  format,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { CalendarFeedItem } from '@health-tracker/shared';
import {
  formatDate,
  formatTime,
  formatDurationBetween,
  layoutWeekEvents,
} from '../../lib/date';
import { formatAppointmentInterval } from '../../features/appointments/utils/duration';
import { formatCentsToBRL } from '../../features/finance/utils/currency';
import { CalendarClock, CheckCircle2, Clock, Receipt, RotateCw } from 'lucide-react';

type MonthViewProps = {
  currentDate: Date;
  feedItems: CalendarFeedItem[];
  onSelectDay: (date: Date) => void;
  onSelectItem: (item: CalendarFeedItem) => void;
};

const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function MonthView({
  currentDate,
  feedItems,
  onSelectDay,
  onSelectItem,
}: MonthViewProps) {
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart, { locale: ptBR });
  const endDate = endOfWeek(monthEnd, { locale: ptBR });
  const todayStart = startOfDay(new Date());

  const days = eachDayOfInterval({ start: startDate, end: endDate });

  // Agrupa os dias em blocos semanais de 7 dias
  const weeks: Date[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
      {/* Cabeçalho dos dias da semana */}
      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
        {WEEKDAYS.map((dayName) => (
          <div key={dayName} className="py-2.5">
            {dayName}
          </div>
        ))}
      </div>

      {/* Grade de semanas do mês com barras de eventos contínuas */}
      <div className="divide-y divide-slate-200 dark:divide-slate-800">
        {weeks.map((weekDays, weekIndex) => {
          const { placedEvents, maxTrack } = layoutWeekEvents(weekDays, feedItems);

          return (
            <div
              key={weekIndex}
              className="relative min-h-[110px] flex flex-col"
            >
              {/* Grade de fundo com as 7 células da semana */}
              <div className="absolute inset-0 grid grid-cols-7 divide-x divide-slate-200 dark:divide-slate-800">
                {weekDays.map((day) => {
                  const isCurrentMonth = isSameMonth(day, currentDate);
                  const isCurrentDay = isToday(day);
                  const isPastDay = isBefore(startOfDay(day), todayStart);

                  return (
                    <div
                      key={day.toISOString()}
                      onClick={() => onSelectDay(day)}
                      className={`relative overflow-hidden h-full p-1.5 transition-colors cursor-pointer group flex flex-col justify-start ${
                        !isCurrentMonth
                          ? 'bg-slate-50/50 text-slate-400 dark:bg-slate-950/20 dark:text-slate-600'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                      }`}
                    >
                      {isPastDay && (
                        <svg
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          data-testid="past-day-x"
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-2 h-[calc(100%-1rem)] w-[calc(100%-1rem)] text-red-500/25 dark:text-red-500/20"
                        >
                          <line
                            x1="6"
                            y1="6"
                            x2="94"
                            y2="94"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            vectorEffect="non-scaling-stroke"
                          />
                          <line
                            x1="94"
                            y1="6"
                            x2="6"
                            y2="94"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            vectorEffect="non-scaling-stroke"
                          />
                        </svg>
                      )}
                      <span
                        className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                          isCurrentDay
                            ? 'bg-indigo-600 text-white font-bold'
                            : isCurrentMonth
                            ? 'text-slate-700 dark:text-slate-300'
                            : 'text-slate-400 dark:text-slate-600'
                        }`}
                      >
                        {format(day, 'd')}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Camada de eventos contínuos da semana */}
              <div
                className="relative z-10 grid grid-cols-7 gap-y-1 pt-8 pb-2 pointer-events-none"
                style={{
                  gridTemplateRows:
                    placedEvents.length > 0
                      ? `repeat(${maxTrack + 1}, 22px)`
                      : '22px',
                }}
              >
                {placedEvents.map(
                  ({
                    item,
                    startIndex,
                    endIndex,
                    track,
                    isActualStart,
                    isActualEnd,
                  }) => {
                    const isAppointment = item.type === 'appointment';
                    const isRecurringBill = item.type === 'recurring_bill';
                    const isPaidBill = isRecurringBill && item.billDetails?.status === 'paid';

                    const tagColor =
                      item.tag?.color || (isRecurringBill ? (isPaidBill ? '#10b981' : '#f59e0b') : isAppointment ? '#10b981' : '#6366f1');

                    const durationStr =
                      isAppointment && !item.isAllDay && item.endTime
                        ? formatDurationBetween(item.startTime, item.endTime)
                        : '';

                    const displayTitle = isRecurringBill && item.billDetails
                      ? `${item.title} · ${formatCentsToBRL(item.billDetails.expectedAmount)}`
                      : durationStr
                      ? `${item.title} (${durationStr})`
                      : item.title;

                    const tooltip = isRecurringBill && item.billDetails
                      ? `${item.title} • ${formatCentsToBRL(item.billDetails.expectedAmount)} (${isPaidBill ? 'Pago' : 'Pendente'})`
                      : item.isAllDay
                      ? `${item.title} (Dia Inteiro)`
                      : isAppointment
                        ? `${displayTitle} · ${formatAppointmentInterval(item.startTime, item.endTime)}`
                        : `${item.title} (${formatDate(item.startTime)} às ${formatTime(item.startTime)} até ${formatDate(item.endTime)} às ${formatTime(item.endTime)})`;

                    const isRecurring = Boolean(
                      !isRecurringBill &&
                      (item.isRecurring ||
                        item.recurringEventId ||
                        item.recurrence)
                    );

                    return (
                      <div
                        key={`${item.id}-w${weekIndex}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectItem(item);
                        }}
                        style={{
                          gridColumnStart: startIndex + 1,
                          gridColumnEnd: endIndex + 2,
                          gridRowStart: track + 1,
                          backgroundColor: `${tagColor}25`,
                          color: tagColor,
                          borderLeft: isActualStart
                            ? `3px solid ${tagColor}`
                            : 'none',
                          borderRight: isActualEnd
                            ? `3px solid ${tagColor}`
                            : 'none',
                        }}
                        className={`pointer-events-auto h-[22px] flex items-center gap-1.5 px-2 text-[11px] font-medium truncate cursor-pointer transition-all hover:opacity-85 shadow-xs ${
                          isActualStart ? 'rounded-l-md ml-1' : 'rounded-l-none ml-0'
                        } ${
                          isActualEnd ? 'rounded-r-md mr-1' : 'rounded-r-none mr-0'
                        }`}
                        title={tooltip}
                      >
                        {isAppointment && (
                          <CalendarClock className="h-3 w-3 shrink-0" />
                        )}
                        {isRecurringBill && (
                          <Receipt className="h-3 w-3 shrink-0" data-testid="bill-icon" />
                        )}
                        {isRecurring && (
                          <RotateCw className="h-2.5 w-2.5 shrink-0 opacity-80" data-testid="recurring-icon" />
                        )}
                        {(item.emoji || item.tag?.emoji) && (
                          <span className="shrink-0" data-testid="event-emoji">
                            {item.emoji || item.tag?.emoji}
                          </span>
                        )}
                        <span className="truncate">{displayTitle}</span>
                        {isRecurringBill && item.billDetails && (
                          <span
                            data-testid="bill-status-badge"
                            className={`ml-auto shrink-0 inline-flex items-center gap-0.5 rounded px-1 py-0.2 text-[9px] font-bold ${
                              isPaidBill
                                ? 'bg-emerald-600/20 text-emerald-700 dark:text-emerald-300'
                                : 'bg-amber-600/20 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {isPaidBill ? (
                              <>
                                <CheckCircle2 className="h-2.5 w-2.5" />
                                <span>Pago</span>
                              </>
                            ) : (
                              <>
                                <Clock className="h-2.5 w-2.5" />
                                <span>Pendente</span>
                              </>
                            )}
                          </span>
                        )}
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
