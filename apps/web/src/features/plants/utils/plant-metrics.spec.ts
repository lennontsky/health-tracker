import { describe, it, expect } from 'vitest';
import type { PlantLog } from '@health-tracker/shared';
import {
  calculatePhaseDurationDays,
  calculatePlantAgeDays,
  formatLastNutrient,
  formatLastWatering,
  formatLedStatus,
  formatPhaseDurationLabel,
  formatPlantAgeLabel,
  getSuggestedBatchLedAction,
} from './plant-metrics';

function makeLog(overrides: Partial<PlantLog>): PlantLog {
  return {
    id: 'log-1',
    plantId: 'plant-1',
    userId: 'user-1',
    eventType: 'watering',
    plantPhase: 'vegetative',
    loggedAt: new Date(2026, 10, 22, 9, 0, 0).toISOString(),
    waterVolumeMl: null,
    nutrientName: null,
    nutrientDosage: null,
    pruningAction: null,
    heightCm: null,
    photoUrl: null,
    notes: null,
    createdAt: new Date(2026, 10, 22, 9, 0, 0).toISOString(),
    ...overrides,
  };
}

describe('plant-metrics', () => {
  it('calcula "Dia X de vida" considerando dias civis no fuso local', () => {
    const now = new Date(2026, 10, 22, 20, 0, 0);
    const sameDayLateStart = new Date(2026, 10, 22, 8, 15, 0).toISOString();
    const tenDaysAgo = new Date(2026, 10, 12, 23, 50, 0).toISOString();

    expect(calculatePlantAgeDays(sameDayLateStart, now)).toBe(1);
    expect(formatPlantAgeLabel(sameDayLateStart, now)).toBe('Dia 1 de vida');

    expect(calculatePlantAgeDays(tenDaysAgo, now)).toBe(11);
    expect(formatPlantAgeLabel(tenDaysAgo, now)).toBe('Dia 11 de vida');
  });

  it('calcula e formata a duração na fase atual', () => {
    const now = new Date(2026, 10, 22, 15, 0, 0);

    expect(
      formatPhaseDurationLabel(new Date(2026, 10, 22, 9, 0, 0).toISOString(), now),
    ).toBe('Na fase desde hoje');
    expect(
      calculatePhaseDurationDays(new Date(2026, 10, 21, 9, 0, 0).toISOString(), now),
    ).toBe(1);
    expect(
      formatPhaseDurationLabel(new Date(2026, 10, 21, 9, 0, 0).toISOString(), now),
    ).toBe('1 dia nesta fase');
    expect(
      formatPhaseDurationLabel(new Date(2026, 10, 10, 9, 0, 0).toISOString(), now),
    ).toBe('12 dias nesta fase');
  });

  it('formata o status do LED hoje, ontem, anterior e sem registro', () => {
    const now = new Date(2026, 10, 22, 18, 0, 0);

    expect(formatLedStatus(null, now)).toEqual({
      label: 'LED sem registro',
      isOn: null,
      isToday: false,
    });

    const onToday = makeLog({
      eventType: 'led_on',
      loggedAt: new Date(2026, 10, 22, 6, 30, 0).toISOString(),
    });
    expect(formatLedStatus(onToday, now)).toEqual({
      label: '💡 Ligado às 06:30',
      isOn: true,
      isToday: true,
    });

    const offYesterday = makeLog({
      eventType: 'led_off',
      loggedAt: new Date(2026, 10, 21, 22, 15, 0).toISOString(),
    });
    expect(formatLedStatus(offYesterday, now)).toEqual({
      label: '🌑 Desligado ontem às 22:15',
      isOn: false,
      isToday: false,
    });

    const onOlder = makeLog({
      eventType: 'led_on',
      loggedAt: new Date(2026, 10, 18, 7, 5, 0).toISOString(),
    });
    expect(formatLedStatus(onOlder, now)).toEqual({
      label: '💡 Ligado em 18/11 às 07:05',
      isOn: true,
      isToday: false,
    });
  });

  it('sugere ação em lote de LED com base nas plantas ativas Indoor', () => {
    const offIndoor = {
      environment: 'indoor' as const,
      phase: 'vegetative' as const,
      latestLedLog: makeLog({ eventType: 'led_off' }),
    };
    const onIndoor = {
      environment: 'indoor' as const,
      phase: 'flowering' as const,
      latestLedLog: makeLog({ eventType: 'led_on' }),
    };
    const harvestedOnIndoor = {
      environment: 'indoor' as const,
      phase: 'harvested' as const,
      latestLedLog: makeLog({ eventType: 'led_on' }),
    };

    expect(getSuggestedBatchLedAction([offIndoor])).toBe('led_on');
    expect(getSuggestedBatchLedAction([offIndoor, onIndoor])).toBe('led_off');
    expect(getSuggestedBatchLedAction([offIndoor, harvestedOnIndoor])).toBe('led_on');
  });

  it('formata última rega e último nutriente em fuso local', () => {
    const now = new Date(2026, 10, 22, 18, 0, 0);

    expect(formatLastWatering(null, now)).toBe('💧 Última rega: sem registro');
    expect(
      formatLastWatering(
        makeLog({
          eventType: 'watering',
          waterVolumeMl: 650,
          loggedAt: new Date(2026, 10, 22, 8, 45, 0).toISOString(),
        }),
        now,
      ),
    ).toBe('💧 Última rega: hoje às 08:45 (650 ml)');

    expect(formatLastNutrient(null, now)).toBe('🧪 Último nutriente: sem registro');
    expect(
      formatLastNutrient(
        makeLog({
          eventType: 'nutrient',
          nutrientName: 'Biobizz Grow',
          nutrientDosage: '2 ml/L',
          loggedAt: new Date(2026, 10, 20, 10, 0, 0).toISOString(),
        }),
        now,
      ),
    ).toBe('🧪 Último nutriente: Biobizz Grow (2 ml/L) · há 2 dias');
  });
});
