import type { SleepLog, SleepLogInput } from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export const sleepApi = {
  list: (subjectId?: string) =>
    api.get<SleepLog[]>(subjectId ? `/api/sleep?subjectId=${subjectId}` : '/api/sleep'),
  create: (input: SleepLogInput & { subjectId?: string }) => api.post<SleepLog>('/api/sleep', input),
  update: (id: string, input: Partial<SleepLogInput>) =>
    api.patch<SleepLog>(`/api/sleep/${id}`, input),
  remove: (id: string) => api.delete<void>(`/api/sleep/${id}`),
};
