import { describe, expect, it } from 'vitest';
import {
  copyWeekMealPlanSchema,
  createMealPlanSchema,
  mealPlanSchema,
  mealPlanSlotSchema,
  updateMealPlanSchema,
} from './meal-plan.schema.js';

describe('Meal Plan Schemas', () => {
  it('validates mealPlanSlotSchema correctly', () => {
    expect(mealPlanSlotSchema.safeParse('breakfast').success).toBe(true);
    expect(mealPlanSlotSchema.safeParse('lunch').success).toBe(true);
    expect(mealPlanSlotSchema.safeParse('snack').success).toBe(true);
    expect(mealPlanSlotSchema.safeParse('dinner').success).toBe(true);
    expect(mealPlanSlotSchema.safeParse('supper').success).toBe(false);
  });

  it('validates createMealPlanSchema with valid inputs', () => {
    const valid = {
      date: '2026-10-21',
      slot: 'lunch',
      title: 'Frango Grelhado com Salada',
      recipeId: '3f9f7435-0814-4eb4-b976-b6aa6b23b497',
      notes: 'Marmita congelada',
    };
    const parsed = createMealPlanSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
  });

  it('rejects createMealPlanSchema with invalid date format', () => {
    const invalidDate = {
      date: '21/10/2026',
      slot: 'lunch',
      title: 'Almoço',
    };
    const parsed = createMealPlanSchema.safeParse(invalidDate);
    expect(parsed.success).toBe(false);
  });

  it('rejects createMealPlanSchema with empty title', () => {
    const emptyTitle = {
      date: '2026-10-21',
      slot: 'dinner',
      title: '   ',
    };
    const parsed = createMealPlanSchema.safeParse(emptyTitle);
    expect(parsed.success).toBe(false);
  });

  it('validates updateMealPlanSchema', () => {
    expect(
      updateMealPlanSchema.safeParse({ title: 'Sopa de Legumes' }).success,
    ).toBe(true);
    expect(updateMealPlanSchema.safeParse({}).success).toBe(false);
  });

  it('validates copyWeekMealPlanSchema', () => {
    const valid = {
      sourceStartDate: '2026-10-12',
      targetStartDate: '2026-10-19',
      overwrite: true,
    };
    const parsed = copyWeekMealPlanSchema.safeParse(valid);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.overwrite).toBe(true);
    }
  });

  it('validates full mealPlanSchema object', () => {
    const full = {
      id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      userId: 'user-1',
      familyId: 'fam-1',
      date: '2026-10-21',
      slot: 'breakfast',
      title: 'Ovos mexidos com café',
      recipeId: null,
      mealId: null,
      notes: null,
      createdAt: '2026-10-21T07:00:00.000Z',
      isConsumed: false,
    };
    const parsed = mealPlanSchema.safeParse(full);
    expect(parsed.success).toBe(true);
  });
});
