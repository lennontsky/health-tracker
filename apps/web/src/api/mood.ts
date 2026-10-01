import type { MoodLog, MoodLogInput } from '@health-tracker/shared';
import { api } from '../lib/api-client';

export const moodApi = {
  list: () => api.get<MoodLog[]>('/api/mood'),
  create: (input: MoodLogInput) => api.post<MoodLog>('/api/mood', input),
  remove: (id: string) => api.delete<void>(`/api/mood/${id}`),
};
