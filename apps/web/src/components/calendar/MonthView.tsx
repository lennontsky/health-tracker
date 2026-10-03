import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  format,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { CalendarFeedItem } from '@health-tracker/shared';
import { formatTime } from '../../lib/date';
import { CalendarClock } from 'lucide-react';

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

  // Agrupa os itens por data YYYY-MM-DD
  const getItemsForDay = (day: Date) => {
    return feedItems.filter((item) => {
      const itemDate = new Date(item.startTime);
      return isSameDay(itemDate, day);
    });
  };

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

      {/* Grade de dias do mês */}
      <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 dark:divide-slate-800">
        {days.map((day) => {
          const isCurrentMonth = isSameMonth(day, currentDate);
          const isCurrentDay = isToday(day);
          const dayItems = getItemsForDay(day);

          return (
            <div
              key={day.toISOString()}
              onClick={() => onSelectDay(day)}
              className={`min-h-[105px] p-1.5 transition-colors cursor-pointer group flex flex-col justify-between ${
                !isCurrentMonth
                  ? 'bg-slate-50/50 text-slate-400 dark:bg-slate-950/20 dark:text-slate-600'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
              }`}
            >
              <div className="flex items-center justify-between">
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

                {dayItems.length > 3 && (
                  <span className="text-[10px] font-medium text-slate-400">
                    +{dayItems.length - 2}
                  </span>
                )}
              </div>

              {/* Lista compacta de eventos/consultas do dia */}
              <div className="mt-1 space-y-1 flex-1 overflow-hidden">
                {dayItems.slice(0, 3).map((item) => {
                  const isAppointment = item.type === 'appointment';
                  const tagColor = item.tag?.color || (isAppointment ? '#10b981' : '#6366f1');

                  return (
                    <div
                      key={item.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectItem(item);
                      }}
                      className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium truncate transition-all hover:opacity-80"
                      style={{
                        backgroundColor: `${tagColor}20`,
                        color: tagColor,
                        borderLeft: `2.5px solid ${tagColor}`,
                      }}
                      title={`${item.title} (${item.isAllDay ? 'Dia Inteiro' : formatTime(item.startTime)})`}
                    >
                      {isAppointment && (
                        <CalendarClock className="h-2.5 w-2.5 shrink-0" />
                      )}
                      <span className="truncate">{item.title}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
