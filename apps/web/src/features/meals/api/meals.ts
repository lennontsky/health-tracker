import type { Meal, MealInput } from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

function buildMealFormData(input: Partial<MealInput>, photo?: File | null) {
  const formData = new FormData();

  if (input.category) formData.append('category', input.category);
  if (input.description) formData.append('description', input.description);
  if (input.eatenAt) formData.append('eatenAt', input.eatenAt);
  if (input.subjectId) formData.append('subjectId', input.subjectId);
  if (input.items && Array.isArray(input.items)) {
    formData.append('items', JSON.stringify(input.items));
  }
  if (input.tags) formData.append('tags', JSON.stringify(input.tags));
  if (photo) formData.append('photo', photo);

  return formData;
}

export const mealsApi = {
  list: (subjectId?: string, tag?: string) => {
    const params = new URLSearchParams();
    if (subjectId) params.append('subjectId', subjectId);
    if (tag) params.append('tag', tag);
    const queryString = params.toString();
    return api.get<Meal[]>(queryString ? `/api/meals?${queryString}` : '/api/meals');
  },

  create: (input: MealInput, photo?: File | null) =>
    api.post<Meal>('/api/meals', buildMealFormData(input, photo)),

  update: (id: string, input: Partial<MealInput>, photo?: File | null) =>
    api.patch<Meal>(`/api/meals/${id}`, buildMealFormData(input, photo)),

  remove: (id: string) => api.delete<void>(`/api/meals/${id}`),
};
