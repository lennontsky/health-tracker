import type { SubstanceInput, SubstanceLog } from '@health-tracker/shared';
import { api } from '../lib/api-client';

export const substancesApi = {
  listLogs: async (): Promise<SubstanceLog[]> => {
    return api.get<SubstanceLog[]>('/api/substances/log');
  },

  createLog: async (input: SubstanceInput): Promise<SubstanceLog> => {
    return api.post<SubstanceLog>('/api/substances/log', input);
  },

  removeLog: async (id: string): Promise<void> => {
    await api.delete(`/api/substances/log/${id}`);
  },
};
