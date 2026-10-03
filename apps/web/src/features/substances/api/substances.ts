import type { SubstanceInput, SubstanceLog } from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export const substancesApi = {
  listLogs: async (subjectId?: string): Promise<SubstanceLog[]> => {
    return api.get<SubstanceLog[]>(subjectId ? `/api/substances/log?subjectId=${subjectId}` : '/api/substances/log');
  },

  createLog: async (input: SubstanceInput): Promise<SubstanceLog> => {
    return api.post<SubstanceLog>('/api/substances/log', input);
  },

  updateLog: async (id: string, input: Partial<SubstanceInput>): Promise<SubstanceLog> => {
    return api.patch<SubstanceLog>(`/api/substances/log/${id}`, input);
  },

  removeLog: async (id: string): Promise<void> => {
    await api.delete(`/api/substances/log/${id}`);
  },
};
