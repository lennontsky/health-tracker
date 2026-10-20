import { describe, expect, it } from 'vitest';
import {
  HABIT_FREQUENCIES,
  HABIT_RITUALS,
  habitInputSchema,
  habitLogInputSchema,
} from './habit.schema.js';

describe('habit.schema', () => {
  it('validates a valid habit input', () => {
    const valid = {
      name: 'Beber 2L de Água',
      description: 'Manter hidratação ao longo do dia',
      frequency: 'daily',
      targetCount: 2,
      unit: 'litros',
      ritual: 'anytime',
      icon: '💧',
      color: '#3B82F6',
    };

    const parsed = habitInputSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
  });

  it('rejects empty habit name', () => {
    const invalid = {
      name: '',
      frequency: 'daily',
    };

    const parsed = habitInputSchema.safeParse(invalid);
    expect(parsed.success).toBe(false);
  });

  it('validates habit check-in log input', () => {
    const validLog = {
      habitId: '00000000-0000-0000-0000-000000000001',
      completedDate: '2026-10-20',
      count: 1,
      notes: 'Feito pela manhã',
    };

    const parsed = habitLogInputSchema.safeParse(validLog);
    expect(parsed.success).toBe(true);
  });

  it('rejects invalid completedDate format', () => {
    const invalidLog = {
      habitId: '00000000-0000-0000-0000-000000000001',
      completedDate: '20/10/2026',
    };

    const parsed = habitLogInputSchema.safeParse(invalidLog);
    expect(parsed.success).toBe(false);
  });

  it('contains expected frequencies and rituals', () => {
    expect(HABIT_FREQUENCIES).toEqual(['daily', 'weekly', 'custom_days']);
    expect(HABIT_RITUALS).toEqual(['morning', 'evening', 'anytime', 'custom']);
  });
});
