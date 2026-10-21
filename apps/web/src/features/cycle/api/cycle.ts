import type {
  CycleLog,
  CycleLogInput,
  CyclePrediction,
} from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export const cycleApi = {
  list: (
    subjectId?: string,
    range?: { startDate?: string; endDate?: string },
  ) => {
    const params = new URLSearchParams();
    if (subjectId) params.set('subjectId', subjectId);
    if (range?.startDate) params.set('startDate', range.startDate);
    if (range?.endDate) params.set('endDate', range.endDate);

    const query = params.toString();
    return api.get<CycleLog[]>(query ? `/api/cycle?${query}` : '/api/cycle');
  },

  getPredictions: (subjectId?: string) => {
    const params = new URLSearchParams();
    if (subjectId) params.set('subjectId', subjectId);

    const query = params.toString();
    return api.get<CyclePrediction>(
      query ? `/api/cycle/predictions?${query}` : '/api/cycle/predictions',
    );
  },

  upsert: (input: CycleLogInput) => api.post<CycleLog>('/api/cycle', input),

  delete: (id: string) => api.delete<{ success: boolean }>(`/api/cycle/${id}`),
};
