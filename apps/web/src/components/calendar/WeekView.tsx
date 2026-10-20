import {
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameDay,
  isToday,
  format,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { CalendarFeedItem } from '@health-tracker/shared';
import { formatTime, formatDurationBetween, isMultiDayInterval, layoutWeekEvents } from '../../lib/date';
import { formatCentsToBRL } from '../../features/finance/utils/currency';
import { CalendarClock, CheckCircle2, Clock, Receipt, RotateCw } from 'lucide-react';
import { useRef, useEffect } from 'react';

type WeekViewProps = {
  currentDate: Date;
  feedItems: CalendarFeedItem[];
  onSelectTimeSlot: (date: Date, hour: number) => void;
  onSelectItem: (item: CalendarFeedItem) => void;
};

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_HEIGHT = 56; // 56px por hora

function computeDayColumns(items: CalendarFeedItem[]) {
  const sorted = [...items].sort(
    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
  );

  const clusters: CalendarFeedItem[][] = [];
  let currentCluster: CalendarFeedItem[] = [];
  let clusterEnd = 0;

  for (const item of sorted) {
    const start = new Date(item.startTime).getTime();
    const end = new Date(item.endTime).getTime();

    if (currentCluster.length === 0) {
      currentCluster.push(item);
      clusterEnd = end;
    } else if (start < clusterEnd) {
      currentCluster.push(item);
      clusterEnd = Math.max(clusterEnd, end);
    } else {
      clusters.push(currentCluster);
      currentCluster = [item];
      clusterEnd = end;
    }
  }
  if (currentCluster.length > 0) {
    clusters.push(currentCluster);
  }

  const layoutMap = new Map<string, { colIndex: number; totalCols: number }>();

  for (const cluster of clusters) {
    const columns: number[] = [];
    for (const item of cluster) {
      const start = new Date(item.startTime).getTime();
      const end = new Date(item.endTime).getTime();
      let placedCol = -1;
      for (let c = 0; c < columns.length; c++) {
        if (columns[c] <= start) {
          columns[c] = end;
          placedCol = c;
          break;
        }
      }
      if (placedCol === -1) {
        placedCol = columns.length;
        columns.push(end);
      }
      layoutMap.set(item.id, { colIndex: placedCol, totalCols: 1 });
    }
    const totalCols = columns.length;
    for (const item of cluster) {
      const entry = layoutMap.get(item.id)!;
      entry.totalCols = totalCols;
    }
  }

  return layoutMap;
}

export function WeekView({
  currentDate,
  feedItems,
  onSelectTimeSlot,
  onSelectItem,
}: WeekViewProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const weekStart = startOfWeek(currentDate, { locale: ptBR });
  const weekEnd = endOfWeek(currentDate, { locale: ptBR });
  const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

  // Faz scroll automático para por volta das 07:00 da manhã ao carregar
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 7 * HOUR_HEIGHT;
    }
  }, []);

  // Separa itens do cabeçalho (dia inteiro ou multi-dia >= 24h) e eventos de grade horária
  const isHeaderItem = (item: CalendarFeedItem) => {
    return item.isAllDay || isMultiDayInterval(item.startTime, item.endTime);
  };

  const headerItems = feedItems.filter(isHeaderItem);
  const timedItems = feedItems.filter((i) => !isHeaderItem(i));
  const headerLayout = layoutWeekEvents(days, headerItems);

  // Calcula posicionamento de um evento na coluna
  const getItemStyle = (item: CalendarFeedItem) => {
    const start = new Date(item.startTime);
    const end = new Date(item.endTime);

    const startMinutes = start.getHours() * 60 + start.getMinutes();
    const durationMinutes = Math.max(
      30,
      Math.round((end.getTime() - start.getTime()) / 60000)
    );

    const top = (startMinutes / 60) * HOUR_HEIGHT;
    const height = Math.max(26, (durationMinutes / 60) * HOUR_HEIGHT - 2);

    return { top: `${top}px`, height: `${height}px` };
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 overflow-hidden flex flex-col">
      {/* Seção Superior Fixa: Dias da semana e seção de Dia Inteiro */}
      <div className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/40">
        <div className="grid grid-cols-[60px_repeat(7,1fr)]">
          <div className="p-2 text-center text-xs font-semibold text-slate-400 border-r border-slate-200 dark:border-slate-800">
            Fuso
          </div>

          {days.map((day) => {
            const isCurrentDay = isToday(day);
            return (
              <div
                key={day.toISOString()}
                className="py-2.5 text-center border-r last:border-r-0 border-slate-200 dark:border-slate-800"
              >
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {format(day, 'EEE', { locale: ptBR }).toUpperCase()}
                </div>
                <div
                  className={`mx-auto mt-0.5 flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${
                    isCurrentDay
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {format(day, 'd')}
                </div>
              </div>
            );
          })}
        </div>

        {/* Seção de Dia Inteiro / Multi-dia se houver */}
        {headerItems.length > 0 && (
          <div className="grid grid-cols-[60px_repeat(7,1fr)] border-t border-slate-200 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-900/50 relative">
            <div className="p-1.5 text-right text-[10px] font-medium text-slate-400 border-r border-slate-200 dark:border-slate-800 flex items-center justify-end">
              Dia todo
            </div>

            {/* Colunas dos 7 dias com divisórias */}
            <div className="col-span-7 grid grid-cols-7 divide-x divide-slate-200 dark:divide-slate-800 h-full min-h-[34px]">
              {days.map((day) => (
                <div key={day.toISOString()} className="h-full" />
              ))}
            </div>

            {/* Camada de eventos contínuos no topo */}
            <div
              className="absolute left-[60px] right-0 top-0 bottom-0 grid grid-cols-7 gap-y-1 p-1 pointer-events-none"
              style={{
                gridTemplateRows: `repeat(${headerLayout.maxTrack + 1}, 22px)`,
              }}
            >
              {headerLayout.placedEvents.map(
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
                  const isRecurring = Boolean(
                    !isRecurringBill &&
                    (item.isRecurring ||
                      item.recurringEventId ||
                      item.recurrence)
                  );

                  const displayTitle = isRecurringBill && item.billDetails
                    ? `${item.title} · ${formatCentsToBRL(item.billDetails.expectedAmount)}`
                    : item.title;

                  const tooltip = isRecurringBill && item.billDetails
                    ? `${item.title} • ${formatCentsToBRL(item.billDetails.expectedAmount)} (${isPaidBill ? 'Pago' : 'Pendente'})`
                    : `${item.title} (${
                        item.isAllDay
                          ? 'Dia Inteiro'
                          : `${formatTime(item.startTime)} - ${formatTime(item.endTime)}`
                      })`;

                  return (
                    <div
                      key={`${item.id}-week`}
                      onClick={() => onSelectItem(item)}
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
                      className={`pointer-events-auto h-[22px] flex items-center gap-1.5 px-2 text-[10px] font-medium truncate cursor-pointer hover:opacity-85 shadow-xs transition-all ${
                        isActualStart ? 'rounded-l-md ml-0.5' : 'rounded-l-none ml-0'
                      } ${
                        isActualEnd ? 'rounded-r-md mr-0.5' : 'rounded-r-none mr-0'
                      }`}
                      title={tooltip}
                    >
                      {isAppointment && (
                        <CalendarClock className="h-2.5 w-2.5 shrink-0" />
                      )}
                      {isRecurringBill && (
                        <Receipt className="h-2.5 w-2.5 shrink-0" data-testid="bill-icon" />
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
                          className={`ml-auto shrink-0 inline-flex items-center gap-0.5 rounded px-1 py-0.2 text-[8px] font-bold ${
                            isPaidBill
                              ? 'bg-emerald-600/20 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-600/20 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {isPaidBill ? (
                            <>
                              <CheckCircle2 className="h-2 w-2" />
                              <span>Pago</span>
                            </>
                          ) : (
                            <>
                              <Clock className="h-2 w-2" />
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
        )}
      </div>

      {/* Grid com scroll vertical de 24 horas */}
      <div
        ref={scrollContainerRef}
        className="max-h-[620px] overflow-y-auto overflow-x-hidden relative"
      >
        <div
          className="grid grid-cols-[60px_repeat(7,1fr)] relative"
          style={{ height: `${24 * HOUR_HEIGHT}px` }}
        >
          {/* Coluna de Marcadores de Horas */}
          <div className="border-r border-slate-200 dark:border-slate-800 select-none">
            {HOURS.map((hour) => (
              <div
                key={hour}
                className="relative text-right pr-2 text-[11px] font-medium text-slate-400"
                style={{ height: `${HOUR_HEIGHT}px` }}
              >
                <span className="relative -top-2">
                  {hour.toString().padStart(2, '0')}:00
                </span>
              </div>
            ))}
          </div>

          {/* 7 Colunas para os dias da semana */}
          {days.map((day) => {
            const dayItems = timedItems.filter((item) =>
              isSameDay(new Date(item.startTime), day)
            );
            const dayColumns = computeDayColumns(dayItems);

            return (
              <div
                key={day.toISOString()}
                className="relative border-r last:border-r-0 border-slate-200 dark:border-slate-800"
              >
                {/* Linhas horizontais de cada hora */}
                {HOURS.map((hour) => (
                  <div
                    key={hour}
                    onClick={() => onSelectTimeSlot(day, hour)}
                    className="border-b border-slate-100 hover:bg-indigo-50/20 dark:border-slate-800/60 dark:hover:bg-indigo-950/10 cursor-pointer transition-colors"
                    style={{ height: `${HOUR_HEIGHT}px` }}
                  />
                ))}

                {/* Blocos de Eventos / Consultas proporcionais */}
                {dayItems.map((item) => {
                  const style = getItemStyle(item);
                  const isAppointment = item.type === 'appointment';
                  const tagColor = item.tag?.color || (isAppointment ? '#10b981' : '#6366f1');
                  const layout = dayColumns.get(item.id) || { colIndex: 0, totalCols: 1 };
                  const widthPercent = 100 / layout.totalCols;
                  const leftPercent = layout.colIndex * widthPercent;

                  const durationStr =
                    isAppointment && !item.isAllDay && item.endTime
                      ? formatDurationBetween(item.startTime, item.endTime)
                      : '';
                  const displayTitle = durationStr
                    ? `${item.title} (${durationStr})`
                    : item.title;

                  const isRecurring = Boolean(
                    item.isRecurring ||
                    item.recurringEventId ||
                    item.recurrence
                  );

                  return (
                    <div
                      key={item.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectItem(item);
                      }}
                      style={{
                        ...style,
                        left: `calc(${leftPercent}% + 2px)`,
                        width: `calc(${widthPercent}% - 4px)`,
                        backgroundColor: `${tagColor}20`,
                        color: tagColor,
                        borderLeft: `3px solid ${tagColor}`,
                      }}
                      className="absolute z-10 overflow-hidden rounded-md p-1.5 text-xs font-semibold shadow-xs cursor-pointer transition-all hover:ring-2 hover:ring-indigo-500/40"
                    >
                      <div className="flex items-center gap-1 leading-tight">
                        {isAppointment && (
                          <CalendarClock className="h-3 w-3 shrink-0" />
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
                      </div>
                      <div className="text-[10px] opacity-80 mt-0.5">
                        {formatTime(item.startTime)} - {formatTime(item.endTime)}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
