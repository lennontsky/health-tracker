import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isToday,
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
import { CalendarClock, RotateCw } from 'lucide-react';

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

                  return (
                    <div
                      key={day.toISOString()}
                      onClick={() => onSelectDay(day)}
                      className={`h-full p-1.5 transition-colors cursor-pointer group flex flex-col justify-start ${
                        !isCurrentMonth
                          ? 'bg-slate-50/50 text-slate-400 dark:bg-slate-950/20 dark:text-slate-600'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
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
                    const tagColor =
                      item.tag?.color || (isAppointment ? '#10b981' : '#6366f1');

                    const durationStr =
                      isAppointment && !item.isAllDay && item.endTime
                        ? formatDurationBetween(item.startTime, item.endTime)
                        : '';

                    const displayTitle = durationStr
                      ? `${item.title} (${durationStr})`
                      : item.title;

                    const tooltip = item.isAllDay
                      ? `${item.title} (Dia Inteiro)`
                      : isAppointment
                        ? `${displayTitle} · ${formatAppointmentInterval(item.startTime, item.endTime)}`
                        : `${item.title} (${formatDate(item.startTime)} às ${formatTime(item.startTime)} até ${formatDate(item.endTime)} às ${formatTime(item.endTime)})`;

                    const isRecurring = Boolean(
                      item.isRecurring ||
                      item.recurringEventId ||
                      item.recurrence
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
                        {isRecurring && (
                          <RotateCw className="h-2.5 w-2.5 shrink-0 opacity-80" data-testid="recurring-icon" />
                        )}
                        <span className="truncate">{displayTitle}</span>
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
