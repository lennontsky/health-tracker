import { addMinutes, format, isSameDay, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { isoToLocalInput, localInputToISO } from '../../../lib/date';

export type PresetMinuteValue = 15 | 30 | 45 | 60 | 1440;
export type DurationPresetOption = PresetMinuteValue | 'custom';

export interface DurationPreset {
  value: PresetMinuteValue;
  label: string;
}

export const APPOINTMENT_DURATION_PRESETS: readonly DurationPreset[] = [
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 45, label: '45 min' },
  { value: 60, label: '1h' },
  { value: 1440, label: '1 dia' },
] as const;

export const DEFAULT_APPOINTMENT_DURATION = 60; // 60 minutos (1 hora)

/**
 * Calcula a data de término adicionando a quantidade de minutos fornecida.
 */
export function calculateEndTime(start: string | Date, minutes: number): Date {
  const base = typeof start === 'string' ? parseISO(start) : start;
  return addMinutes(base, minutes);
}

/**
 * Calcula o valor de término para campos de input local (<input type="datetime-local">).
 */
export function calculateLocalEndTime(startLocalInput: string, minutes: number): string {
  if (!startLocalInput) return '';
  try {
    const isoStart = localInputToISO(startLocalInput);
    const endDate = addMinutes(parseISO(isoStart), minutes);
    return isoToLocalInput(endDate.toISOString());
  } catch {
    return '';
  }
}

/**
 * Formata os minutos de duração em uma string amigável compacta (ex: "15min", "30min", "1h", "1h 30min", "1d", "1d 1h").
 */
export function formatDurationLabel(minutes: number): string {
  if (minutes <= 0) return '';

  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (mins > 0) parts.push(`${mins}min`);

  return parts.length > 0 ? parts.join(' ') : '0min';
}

/**
 * Formata o intervalo completo da consulta para exibição em cards e dashboard.
 * - Sem endTime: exibe formato padrão "dd/MM/yyyy 'às' HH:mm".
 * - No mesmo dia: "dd/MM/yyyy das HH:mm às HH:mm (1h)".
 * - Em dias diferentes: "dd/MM/yyyy às HH:mm até dd/MM/yyyy às HH:mm (1 dia)".
 */
export function formatAppointmentInterval(
  appointmentAtIso: string,
  endTimeIso?: string | null,
): string {
  if (!appointmentAtIso) return '';
  const start = parseISO(appointmentAtIso);
  if (isNaN(start.getTime())) return '';

  if (!endTimeIso) {
    return format(start, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
  }

  const end = parseISO(endTimeIso);
  if (isNaN(end.getTime())) {
    return format(start, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
  }

  const diffMs = end.getTime() - start.getTime();
  const diffMinutes = Math.round(diffMs / 60_000);
  const durationLabel = diffMinutes > 0 ? ` (${formatDurationLabel(diffMinutes)})` : '';

  if (isSameDay(start, end)) {
    const dateFormatted = format(start, 'dd/MM/yyyy', { locale: ptBR });
    const startTime = format(start, 'HH:mm', { locale: ptBR });
    const endTime = format(end, 'HH:mm', { locale: ptBR });
    return `${dateFormatted} das ${startTime} às ${endTime}${durationLabel}`;
  }

  const startFormatted = format(start, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
  const endFormatted = format(end, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
  return `${startFormatted} até ${endFormatted}${durationLabel}`;
}
