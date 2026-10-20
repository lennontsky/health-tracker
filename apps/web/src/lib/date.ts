import { format, formatDistanceToNow, parseISO, startOfDay, endOfDay, isSameDay, addDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { CalendarFeedItem } from '@health-tracker/shared';

/**
 * Todos os timestamps chegam da API em UTC ISO-8601. Aqui formatamos
 * sempre no fuso horário local do navegador, conforme premissa do projeto.
 */

export function formatDateTime(isoString: string): string {
  return format(parseISO(isoString), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
}

export function formatDate(isoString: string): string {
  return format(parseISO(isoString), 'dd/MM/yyyy', { locale: ptBR });
}

export function formatDateFull(date: Date = new Date()): string {
  const formatted = format(date, "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatTime(isoString: string): string {
  return format(parseISO(isoString), 'HH:mm', { locale: ptBR });
}

export function formatRelative(isoString: string): string {
  return formatDistanceToNow(parseISO(isoString), {
    addSuffix: true,
    locale: ptBR,
  });
}

/** Verifica se o timestamp informado é posterior ao momento atual. */
export function isPlannedTime(isoString: string): boolean {
  try {
    return parseISO(isoString).getTime() > Date.now();
  } catch {
    return false;
  }
}

/** Converte um valor de <input type="datetime-local"> (hora local) para ISO UTC. */
export function localInputToISO(localValue: string): string {
  return new Date(localValue).toISOString();
}

/** Converte um ISO UTC para o formato aceito por <input type="datetime-local">. */
export function isoToLocalInput(isoString: string): string {
  const date = parseISO(isoString);
  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  const localDate = new Date(date.getTime() - offsetMs);
  return localDate.toISOString().slice(0, 16);
}

/** Valor padrão (agora) para <input type="datetime-local">. */
export function nowForLocalInput(): string {
  return isoToLocalInput(new Date().toISOString());
}

/** Calcula a duração entre dois ISO strings e formata no padrão compacto (ex: "15min", "1h", "7h 30min", "1d 1h"). */
export function formatDurationBetween(startISO: string, endISO: string): string {
  const diffMs = parseISO(endISO).getTime() - parseISO(startISO).getTime();
  const totalMinutes = Math.round(diffMs / 60_000);
  if (totalMinutes <= 0) return '0min';

  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}min`);

  return parts.length > 0 ? parts.join(' ') : '0min';
}

export type EventDayPosition = 'single' | 'start' | 'middle' | 'end';

/**
 * Verifica se um dia específico coincide ou está contido no intervalo do evento.
 */
export function isDayInInterval(day: Date, startISO: string, endISO?: string | null): boolean {
  const start = parseISO(startISO);
  let end = endISO ? parseISO(endISO) : start;
  if (end < start) {
    end = start;
  }

  const dayStart = startOfDay(day);
  const dayEnd = endOfDay(day);

  if (start > dayEnd) return false;

  // Se o término for exatamente às 00:00:00 de um dia e o evento durar mais de 0ms,
  // esse horário indica encerramento no final do dia anterior.
  if (end.getTime() === dayStart.getTime() && end.getTime() > start.getTime()) {
    return false;
  }

  return end >= dayStart;
}

/**
 * Identifica se um intervalo abrange múltiplos dias do calendário.
 */
export function isMultiDayInterval(startISO: string, endISO?: string | null): boolean {
  if (!endISO) return false;
  const start = parseISO(startISO);
  const end = parseISO(endISO);
  if (end <= start) return false;

  // Ajusta término às 00:00:00 para representar o final do dia anterior
  const effectiveEnd =
    end.getHours() === 0 &&
    end.getMinutes() === 0 &&
    end.getSeconds() === 0 &&
    end.getMilliseconds() === 0
      ? new Date(end.getTime() - 1)
      : end;

  return !isSameDay(start, effectiveEnd);
}

/**
 * Retorna a posição do dia no intervalo de um evento multi-dia:
 * 'single' para eventos de um só dia;
 * 'start' para o primeiro dia;
 * 'middle' para os dias intermediários;
 * 'end' para o último dia.
 */
export function getEventDayPosition(
  day: Date,
  startISO: string,
  endISO?: string | null
): EventDayPosition {
  if (!isMultiDayInterval(startISO, endISO)) {
    return 'single';
  }

  if (!isDayInInterval(day, startISO, endISO)) {
    return 'single';
  }

  const start = parseISO(startISO);
  const end = parseISO(endISO!);
  const effectiveEnd =
    end.getHours() === 0 &&
    end.getMinutes() === 0 &&
    end.getSeconds() === 0 &&
    end.getMilliseconds() === 0
      ? new Date(end.getTime() - 1)
      : end;

  const isStart = isSameDay(day, start);
  const isEnd = isSameDay(day, effectiveEnd);

  if (isStart && isEnd) return 'single';
  if (isStart) return 'start';
  if (isEnd) return 'end';
  return 'middle';
}

export type PlacedEvent = {
  item: CalendarFeedItem;
  startIndex: number;
  endIndex: number;
  track: number;
  isActualStart: boolean;
  isActualEnd: boolean;
};

/**
 * Calcula a disposição e tracks contínuos de eventos em uma semana (7 dias).
 * Garante que eventos multi-dia sejam contínuos em colunas e que tracks não colidam.
 */
export function layoutWeekEvents(
  weekDays: Date[],
  feedItems: CalendarFeedItem[]
): { placedEvents: PlacedEvent[]; maxTrack: number } {
  if (weekDays.length === 0 || feedItems.length === 0) {
    return { placedEvents: [], maxTrack: 0 };
  }

  const weekStart = startOfDay(weekDays[0]);
  const weekEnd = endOfDay(weekDays[weekDays.length - 1]);

  // Filtra itens com intersecção na semana
  const relevantItems = feedItems.filter((item) => {
    const start = parseISO(item.startTime);
    const end = item.endTime ? parseISO(item.endTime) : start;
    return start <= weekEnd && end >= weekStart;
  });

  const itemsWithSpan: Array<{
    item: CalendarFeedItem;
    startIndex: number;
    endIndex: number;
    isActualStart: boolean;
    isActualEnd: boolean;
    spanLength: number;
  }> = [];

  for (const item of relevantItems) {
    let startIdx = -1;
    let endIdx = -1;

    for (let i = 0; i < weekDays.length; i++) {
      if (isDayInInterval(weekDays[i], item.startTime, item.endTime)) {
        if (startIdx === -1) startIdx = i;
        endIdx = i;
      }
    }

    if (startIdx !== -1 && endIdx !== -1) {
      const isActualStart = isSameDay(parseISO(item.startTime), weekDays[startIdx]);
      const nextDay = addDays(weekDays[endIdx], 1);
      const isActualEnd = !isDayInInterval(nextDay, item.startTime, item.endTime);

      itemsWithSpan.push({
        item,
        startIndex: startIdx,
        endIndex: endIdx,
        isActualStart,
        isActualEnd,
        spanLength: endIdx - startIdx + 1,
      });
    }
  }

  // Ordena eventos: maior duração primeiro (para base contínua), depois início cronológico
  itemsWithSpan.sort((a, b) => {
    if (b.spanLength !== a.spanLength) {
      return b.spanLength - a.spanLength;
    }
    return a.startIndex - b.startIndex;
  });

  const tracks: Array<Array<{ start: number; end: number }>> = [];
  const placedEvents: PlacedEvent[] = [];
  let maxTrack = 0;

  for (const spanItem of itemsWithSpan) {
    let assignedTrack = -1;

    for (let t = 0; t < tracks.length; t++) {
      const collides = tracks[t].some(
        (occupied) => spanItem.startIndex <= occupied.end && spanItem.endIndex >= occupied.start
      );
      if (!collides) {
        assignedTrack = t;
        tracks[t].push({ start: spanItem.startIndex, end: spanItem.endIndex });
        break;
      }
    }

    if (assignedTrack === -1) {
      assignedTrack = tracks.length;
      tracks.push([{ start: spanItem.startIndex, end: spanItem.endIndex }]);
    }

    if (assignedTrack > maxTrack) {
      maxTrack = assignedTrack;
    }

    placedEvents.push({
      item: spanItem.item,
      startIndex: spanItem.startIndex,
      endIndex: spanItem.endIndex,
      track: assignedTrack,
      isActualStart: spanItem.isActualStart,
      isActualEnd: spanItem.isActualEnd,
    });
  }

  return { placedEvents, maxTrack };
}
