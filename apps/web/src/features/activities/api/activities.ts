import type { Activity, ActivityInput } from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export const activitiesApi = {
  list: (subjectId?: string) =>
    api.get<Activity[]>(subjectId ? `/api/activities?subjectId=${subjectId}` : '/api/activities'),

  create: (input: ActivityInput) =>
    api.post<Activity>('/api/activities', input),

  remove: (id: string) => api.delete<void>(`/api/activities/${id}`),
};
