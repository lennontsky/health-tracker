import type {
  ConsumeMealPlanInput,
  CopyWeekMealPlanInput,
  CreateMealPlanInput,
  Meal,
  MealPlan,
  UpdateMealPlanInput,
} from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export const mealPlansApi = {
  list: (startDate: string, endDate: string) => {
    const params = new URLSearchParams({ startDate, endDate });
    return api.get<MealPlan[]>(`/api/meal-plans?${params.toString()}`);
  },

  getById: (id: string) => api.get<MealPlan>(`/api/meal-plans/${id}`),

  upsert: (input: CreateMealPlanInput) =>
    api.post<MealPlan>('/api/meal-plans', input),

  update: (id: string, input: UpdateMealPlanInput) =>
    api.put<MealPlan>(`/api/meal-plans/${id}`, input),

  remove: (id: string) => api.delete<void>(`/api/meal-plans/${id}`),

  copyWeek: (input: CopyWeekMealPlanInput) =>
    api.post<{ copiedCount: number; items: MealPlan[] }>(
      '/api/meal-plans/copy-week',
      input,
    ),

  consume: (id: string, input?: ConsumeMealPlanInput) =>
    api.post<{ meal: Meal; plan: MealPlan }>(
      `/api/meal-plans/${id}/consume`,
      input ?? {},
    ),
};
