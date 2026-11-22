import { differenceInCalendarDays, format, parseISO, startOfDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { PlantLog, PlantWithSummary } from '@health-tracker/shared';

function parseValidDate(isoString: string | null | undefined): Date | null {
  if (!isoString) return null;
  const parsed = parseISO(isoString);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatCareMoment(isoString: string, now: Date): string | null {
  const parsed = parseValidDate(isoString);
  if (!parsed) return null;

  const time = format(parsed, 'HH:mm', { locale: ptBR });
  const diffDays = differenceInCalendarDays(startOfDay(now), startOfDay(parsed));

  if (diffDays <= 0) return `hoje às ${time}`;
  if (diffDays === 1) return `ontem às ${time}`;
  if (diffDays <= 6) return `há ${diffDays} dias`;
  return `em ${format(parsed, 'dd/MM', { locale: ptBR })}`;
}

/**
 * Calcula quantos dias de vida a planta possui no fuso local do navegador ("Dia 1" no início).
 */
export function calculatePlantAgeDays(
  startedAt: string,
  now: Date = new Date(),
): number {
  const started = parseValidDate(startedAt);
  if (!started) return 1;

  const diffDays = differenceInCalendarDays(startOfDay(now), startOfDay(started));
  return Math.max(1, diffDays + 1);
}

export function formatPlantAgeLabel(
  startedAt: string,
  now: Date = new Date(),
): string {
  return `Dia ${calculatePlantAgeDays(startedAt, now)} de vida`;
}

export function calculatePhaseDurationDays(
  phaseStartedAt: string,
  now: Date = new Date(),
): number {
  const started = parseValidDate(phaseStartedAt);
  if (!started) return 0;

  return Math.max(
    0,
    differenceInCalendarDays(startOfDay(now), startOfDay(started)),
  );
}

export function formatPhaseDurationLabel(
  phaseStartedAt: string,
  now: Date = new Date(),
): string {
  const days = calculatePhaseDurationDays(phaseStartedAt, now);
  if (days === 0) return 'Na fase desde hoje';
  if (days === 1) return '1 dia nesta fase';
  return `${days} dias nesta fase`;
}

export type LedStatusSummary = {
  label: string;
  isOn: boolean | null;
  isToday: boolean;
};

/**
 * Formata o estado mais recente do LED em fuso local ("💡 Ligado às HH:mm" / "🌑 Desligado às HH:mm").
 */
export function formatLedStatus(
  latestLedLog: PlantLog | null | undefined,
  now: Date = new Date(),
): LedStatusSummary {
  if (!latestLedLog) {
    return {
      label: 'LED sem registro',
      isOn: null,
      isToday: false,
    };
  }

  const parsed = parseValidDate(latestLedLog.loggedAt);
  const isOn = latestLedLog.eventType === 'led_on';
  const icon = isOn ? '💡' : '🌑';
  const actionLabel = isOn ? 'Ligado' : 'Desligado';

  if (!parsed) {
    return {
      label: `${icon} ${actionLabel}`,
      isOn,
      isToday: false,
    };
  }

  const time = format(parsed, 'HH:mm', { locale: ptBR });
  const diffDays = differenceInCalendarDays(startOfDay(now), startOfDay(parsed));

  if (diffDays <= 0) {
    return {
      label: `${icon} ${actionLabel} às ${time}`,
      isOn,
      isToday: diffDays === 0,
    };
  }

  if (diffDays === 1) {
    return {
      label: `${icon} ${actionLabel} ontem às ${time}`,
      isOn,
      isToday: false,
    };
  }

  const dayStr = format(parsed, 'dd/MM', { locale: ptBR });
  return {
    label: `${icon} ${actionLabel} em ${dayStr} às ${time}`,
    isOn,
    isToday: false,
  };
}

export function isPlantLedCurrentlyOn(
  plant: Pick<PlantWithSummary, 'latestLedLog'>,
): boolean {
  return plant.latestLedLog?.eventType === 'led_on';
}

export function getSuggestedBatchLedAction(
  plants: Pick<PlantWithSummary, 'environment' | 'phase' | 'latestLedLog'>[],
): 'led_on' | 'led_off' {
  const activeIndoor = plants.filter(
    (p) =>
      p.environment === 'indoor' &&
      p.phase !== 'harvested' &&
      p.phase !== 'archived',
  );

  const anyOn = activeIndoor.some((p) => isPlantLedCurrentlyOn(p));
  return anyOn ? 'led_off' : 'led_on';
}

export function formatLastWatering(
  latestWateringLog: PlantLog | null | undefined,
  now: Date = new Date(),
): string {
  if (!latestWateringLog) {
    return '💧 Última rega: sem registro';
  }

  const moment = formatCareMoment(latestWateringLog.loggedAt, now);
  const volume =
    latestWateringLog.waterVolumeMl != null
      ? ` (${latestWateringLog.waterVolumeMl} ml)`
      : '';

  return moment
    ? `💧 Última rega: ${moment}${volume}`
    : `💧 Última rega registrada${volume}`;
}

export function formatLastNutrient(
  latestNutrientLog: PlantLog | null | undefined,
  now: Date = new Date(),
): string {
  if (!latestNutrientLog) {
    return '🧪 Último nutriente: sem registro';
  }

  const moment = formatCareMoment(latestNutrientLog.loggedAt, now);
  const namePart = latestNutrientLog.nutrientName?.trim() || '';
  const dosagePart = latestNutrientLog.nutrientDosage?.trim()
    ? `(${latestNutrientLog.nutrientDosage.trim()})`
    : '';
  const detail = [namePart, dosagePart].filter(Boolean).join(' ');

  if (detail && moment) {
    return `🧪 Último nutriente: ${detail} · ${moment}`;
  }
  if (detail) {
    return `🧪 Último nutriente: ${detail}`;
  }
  return moment
    ? `🧪 Último nutriente: ${moment}`
    : '🧪 Último nutriente: registrado';
}
