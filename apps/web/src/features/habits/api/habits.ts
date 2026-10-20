import type {
  HabitInput,
  HabitsTodaySummary,
  HabitWithProgress,
} from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export const habitsApi = {
  list: (
    subjectId?: string,
    options?: { includeArchived?: boolean; date?: string },
  ) => {
    const params = new URLSearchParams();
    if (subjectId) params.set('subjectId', subjectId);
    if (options?.includeArchived) params.set('includeArchived', 'true');
    if (options?.date) params.set('date', options.date);
    const query = params.toString();
    return api.get<HabitWithProgress[]>(query ? `/api/habits?${query}` : '/api/habits');
  },

  getTodaySummary: (subjectId?: string, date?: string) => {
    const params = new URLSearchParams();
    if (subjectId) params.set('subjectId', subjectId);
    if (date) params.set('date', date);
    const query = params.toString();
    return api.get<HabitsTodaySummary>(
      query ? `/api/habits/today-summary?${query}` : '/api/habits/today-summary',
    );
  },

  getById: (id: string, date?: string) => {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    const query = params.toString();
    return api.get<HabitWithProgress>(query ? `/api/habits/${id}?${query}` : `/api/habits/${id}`);
  },

  create: (input: HabitInput) => api.post<HabitWithProgress>('/api/habits', input),

  update: (id: string, input: HabitInput) =>
    api.put<HabitWithProgress>(`/api/habits/${id}`, input),

  delete: (id: string) => api.delete<void>(`/api/habits/${id}`),

  checkIn: (
    id: string,
    payload?: { completedDate?: string; count?: number; notes?: string },
  ) => api.post<HabitWithProgress>(`/api/habits/${id}/check`, payload || {}),

  undoCheckIn: (id: string, completedDate?: string) => {
    const params = new URLSearchParams();
    if (completedDate) params.set('completedDate', completedDate);
    const query = params.toString();
    return api.delete<HabitWithProgress>(
      query ? `/api/habits/${id}/check?${query}` : `/api/habits/${id}/check`,
    );
  },
};
