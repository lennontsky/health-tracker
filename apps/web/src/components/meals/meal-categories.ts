import type { MealCategory } from '@health-tracker/shared';

export const MEAL_CATEGORY_LABELS: Record<MealCategory, string> = {
  breakfast: 'Café da Manhã',
  lunch: 'Almoço',
  dinner: 'Jantar',
  snack: 'Lanche',
};

export const MEAL_CATEGORIES: MealCategory[] = ['breakfast', 'lunch', 'dinner', 'snack'];
