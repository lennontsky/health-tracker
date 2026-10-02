import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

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

/** Calcula a duração entre dois ISO strings e formata como "7h 30min". */
export function formatDurationBetween(startISO: string, endISO: string): string {
  const diffMs = parseISO(endISO).getTime() - parseISO(startISO).getTime();
  const totalMinutes = Math.round(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) return `${minutes}min`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}min`;
}
