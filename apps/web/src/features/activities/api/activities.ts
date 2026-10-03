import type { Activity, ActivityInput } from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export const activitiesApi = {
  list: () => api.get<Activity[]>('/api/activities'),

  create: (input: ActivityInput) =>
    api.post<Activity>('/api/activities', input),

  remove: (id: string) => api.delete<void>(`/api/activities/${id}`),
};

