import { describe, expect, it } from 'vitest';
import {
  addDays,
  diffInDays,
  detectPeriodsFromLogs,
  PeriodCluster,
} from './cycle.service.js';
import type { CycleLog } from '@health-tracker/shared';

describe('Cycle Service - Calculations & Predictions', () => {
  it('diffInDays calcula a diferença em dias entre duas datas', () => {
    expect(diffInDays('2026-10-20', '2026-10-15')).toBe(5);
    expect(diffInDays('2026-10-15', '2026-10-20')).toBe(-5);
    expect(diffInDays('2026-11-01', '2026-10-31')).toBe(1);
  });

  it('addDays soma e subtrai dias corretamente com mudança de mês', () => {
    expect(addDays('2026-10-20', 5)).toBe('2026-10-25');
    expect(addDays('2026-10-30', 2)).toBe('2026-11-01');
    expect(addDays('2026-10-05', -10)).toBe('2026-09-25');
  });

  it('detectPeriodsFromLogs agrupa dias de sangramento contínuos ou com pequeno gap', () => {
    const dummyLogs: CycleLog[] = [
      {
        id: '1',
        userId: 'u1',
        subjectId: null,
        date: '2026-08-01',
        flow: 'light',
        cramps: 'none',
        mood: null,
        symptoms: [],
        notes: null,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: '2',
        userId: 'u1',
        subjectId: null,
        date: '2026-08-02',
        flow: 'medium',
        cramps: 'moderate',
        symptoms: ['colica'],
        mood: null,
        notes: null,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: '3',
        userId: 'u1',
        subjectId: null,
        date: '2026-08-03',
        flow: 'heavy',
        cramps: 'mild',
        symptoms: [],
        mood: null,
        notes: null,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: '4',
        userId: 'u1',
        subjectId: null,
        date: '2026-08-04',
        flow: 'light',
        cramps: 'none',
        symptoms: [],
        mood: null,
        notes: null,
        createdAt: '',
        updatedAt: '',
      },
      // Next period starting 28 days later
      {
        id: '5',
        userId: 'u1',
        subjectId: null,
        date: '2026-08-29',
        flow: 'medium',
        cramps: 'none',
        symptoms: [],
        mood: null,
        notes: null,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: '6',
        userId: 'u1',
        subjectId: null,
        date: '2026-08-30',
        flow: 'medium',
        cramps: 'none',
        symptoms: [],
        mood: null,
        notes: null,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: '7',
        userId: 'u1',
        subjectId: null,
        date: '2026-08-31',
        flow: 'light',
        cramps: 'none',
        symptoms: [],
        mood: null,
        notes: null,
        createdAt: '',
        updatedAt: '',
      },
    ];

    const periods = detectPeriodsFromLogs(dummyLogs);
    expect(periods).toHaveLength(2);
    expect(periods[0].startDate).toBe('2026-08-01');
    expect(periods[0].endDate).toBe('2026-08-04');
    expect(periods[0].durationDays).toBe(4);

    expect(periods[1].startDate).toBe('2026-08-29');
    expect(periods[1].endDate).toBe('2026-08-31');
    expect(periods[1].durationDays).toBe(3);
  });

  it('detectPeriodsFromLogs ignora dias com flow = none', () => {
    const dummyLogs: CycleLog[] = [
      {
        id: '1',
        userId: 'u1',
        subjectId: null,
        date: '2026-09-01',
        flow: 'none',
        cramps: 'none',
        mood: null,
        symptoms: [],
        notes: null,
        createdAt: '',
        updatedAt: '',
      },
    ];

    expect(detectPeriodsFromLogs(dummyLogs)).toHaveLength(0);
  });
});
