import type { SleepLog, SleepLogInput } from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export const sleepApi = {
  list: () => api.get<SleepLog[]>('/api/sleep'),
  create: (input: SleepLogInput) => api.post<SleepLog>('/api/sleep', input),
  update: (id: string, input: Partial<SleepLogInput>) =>
    api.patch<SleepLog>(`/api/sleep/${id}`, input),
  remove: (id: string) => api.delete<void>(`/api/sleep/${id}`),
};
