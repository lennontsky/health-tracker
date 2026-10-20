import type {
  CreateRecipeInput,
  Recipe,
  UpdateRecipeInput,
} from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export const recipesApi = {
  list: () => api.get<Recipe[]>('/api/recipes'),
  getById: (id: string) => api.get<Recipe>(`/api/recipes/${id}`),
  create: (input: CreateRecipeInput) => api.post<Recipe>('/api/recipes', input),
  update: (id: string, input: UpdateRecipeInput) =>
    api.patch<Recipe>(`/api/recipes/${id}`, input),
  remove: (id: string) => api.delete<void>(`/api/recipes/${id}`),
};
