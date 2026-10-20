import { describe, expect, it } from 'vitest';
import {
  applyRoutinePresetSchema,
  ROUTINE_AREAS,
  routineBlockInputSchema,
} from './routine.schema.js';

describe('routine.schema', () => {
  it('validates a valid routine block input', () => {
    const valid = {
      title: 'Trabalho / Foco',
      area: 'work',
      daysOfWeek: [1, 2, 3, 4, 5],
      startTime: '09:00',
      endTime: '18:00',
      color: '#3B82F6',
      notes: 'Horário comercial',
    };

    const parsed = routineBlockInputSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
  });

  it('rejects if startTime and endTime are equal', () => {
    const invalid = {
      title: 'Igual',
      area: 'study',
      daysOfWeek: [1],
      startTime: '10:00',
      endTime: '10:00',
    };

    const parsed = routineBlockInputSchema.safeParse(invalid);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues[0].message).toContain('Horário de início e término não podem ser iguais');
    }
  });

  it('rejects invalid area', () => {
    const invalid = {
      title: 'Inválido',
      area: 'gaming_all_day',
      daysOfWeek: [0],
      startTime: '10:00',
      endTime: '11:00',
    };

    const parsed = routineBlockInputSchema.safeParse(invalid);
    expect(parsed.success).toBe(false);
  });

  it('rejects empty daysOfWeek', () => {
    const invalid = {
      title: 'Sem dias',
      area: 'sleep',
      daysOfWeek: [],
      startTime: '23:00',
      endTime: '07:00',
    };

    const parsed = routineBlockInputSchema.safeParse(invalid);
    expect(parsed.success).toBe(false);
  });

  it('validates preset application schema', () => {
    const validPreset = {
      presetId: 'standard',
      replaceExisting: true,
    };
    const parsed = applyRoutinePresetSchema.safeParse(validPreset);
    expect(parsed.success).toBe(true);
  });

  it('contains all required routine areas', () => {
    expect(ROUTINE_AREAS).toEqual([
      'work',
      'sleep',
      'fitness',
      'study',
      'family',
      'meals',
      'leisure',
      'other',
    ]);
  });
});
