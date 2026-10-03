import type { MoodLog, MoodLogInput } from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export const moodApi = {
  list: (subjectId?: string) =>
    api.get<MoodLog[]>(subjectId ? `/api/mood?subjectId=${subjectId}` : '/api/mood'),
  create: (input: MoodLogInput) => api.post<MoodLog>('/api/mood', input),
  update: (id: string, input: Partial<MoodLogInput>) =>
    api.patch<MoodLog>(`/api/mood/${id}`, input),
  remove: (id: string) => api.delete<void>(`/api/mood/${id}`),
};
