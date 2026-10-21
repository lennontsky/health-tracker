import { describe, it, expect } from 'vitest';
import {
  cycleLogInputSchema,
  cycleLogSchema,
  cyclePredictionSchema,
  FLOW_INTENSITIES,
  CRAMPS_SEVERITIES,
} from './cycle.schema.js';

describe('cycle.schema', () => {
  it('valida input de log de ciclo com campos obrigatórios', () => {
    const valid = cycleLogInputSchema.parse({
      date: '2026-10-20',
      flow: 'medium',
    });

    expect(valid.date).toBe('2026-10-20');
    expect(valid.flow).toBe('medium');
    expect(valid.cramps).toBe('none');
    expect(valid.symptoms).toEqual([]);
  });

  it('rejeita formato de data inválido', () => {
    expect(() =>
      cycleLogInputSchema.parse({
        date: '20-10-2026',
        flow: 'light',
      }),
    ).toThrow();
  });

  it('permite todos os níveis de fluxo válidos', () => {
    for (const flow of FLOW_INTENSITIES) {
      const res = cycleLogInputSchema.parse({
        date: '2026-10-20',
        flow,
      });
      expect(res.flow).toBe(flow);
    }
  });

  it('permite todos os níveis de cólica válidos', () => {
    for (const cramps of CRAMPS_SEVERITIES) {
      const res = cycleLogInputSchema.parse({
        date: '2026-10-20',
        flow: 'none',
        cramps,
      });
      expect(res.cramps).toBe(cramps);
    }
  });

  it('valida schema completo de CycleLog retornado pelo banco', () => {
    const log = cycleLogSchema.parse({
      id: 'd1c3a57a-a983-46ff-9a22-2be0e786ad22',
      userId: '00000000-0000-0000-0000-000000000001',
      subjectId: null,
      date: '2026-10-20',
      flow: 'heavy',
      cramps: 'severe',
      mood: 'Irritada',
      symptoms: ['colica', 'dor_lombar'],
      notes: 'Fluxo intenso no 2º dia',
      createdAt: '2026-10-20T10:00:00.000Z',
      updatedAt: '2026-10-20T10:00:00.000Z',
    });

    expect(log.id).toBe('d1c3a57a-a983-46ff-9a22-2be0e786ad22');
    expect(log.flow).toBe('heavy');
    expect(log.symptoms).toHaveLength(2);
  });

  it('valida prediction schema com dados suficientes e insuficientes', () => {
    const emptyPrediction = cyclePredictionSchema.parse({
      hasEnoughData: false,
      totalCyclesRecorded: 1,
      averageCycleLength: null,
      averagePeriodLength: null,
      lastPeriodStartDate: '2026-10-15',
      lastPeriodEndDate: '2026-10-19',
      nextPeriodStartDate: null,
      nextPeriodEndDate: null,
      fertileWindowStartDate: null,
      fertileWindowEndDate: null,
      ovulationDate: null,
      currentPhase: 'unknown',
      daysUntilNextPeriod: null,
      currentDayOfCycle: 5,
    });
    expect(emptyPrediction.hasEnoughData).toBe(false);

    const fullPrediction = cyclePredictionSchema.parse({
      hasEnoughData: true,
      totalCyclesRecorded: 3,
      averageCycleLength: 28,
      averagePeriodLength: 5,
      lastPeriodStartDate: '2026-10-01',
      lastPeriodEndDate: '2026-10-05',
      nextPeriodStartDate: '2026-10-29',
      nextPeriodEndDate: '2026-11-02',
      fertileWindowStartDate: '2026-10-11',
      fertileWindowEndDate: '2026-10-16',
      ovulationDate: '2026-10-15',
      currentPhase: 'luteal',
      daysUntilNextPeriod: 9,
      currentDayOfCycle: 20,
    });
    expect(fullPrediction.hasEnoughData).toBe(true);
    expect(fullPrediction.averageCycleLength).toBe(28);
    expect(fullPrediction.currentPhase).toBe('luteal');
  });
});
