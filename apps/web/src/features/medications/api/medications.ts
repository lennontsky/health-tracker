import type {
  Medication,
  MedicationInput,
  MedicationLog,
  MedicationLogInput,
} from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export const medicationsApi = {
  list: (subjectId?: string) =>
    api.get<Medication[]>(subjectId ? `/api/medications?subjectId=${subjectId}` : '/api/medications'),
  create: (input: MedicationInput) =>
    api.post<Medication>('/api/medications', input),
  update: (id: string, input: Partial<MedicationInput>) =>
    api.patch<Medication>(`/api/medications/${id}`, input),
  remove: (id: string) => api.delete<void>(`/api/medications/${id}`),

  listLogs: (subjectId?: string) =>
    api.get<MedicationLog[]>(subjectId ? `/api/medications/log?subjectId=${subjectId}` : '/api/medications/log'),
  createLog: (input: MedicationLogInput) =>
    api.post<MedicationLog>('/api/medications/log', input),
  updateLog: (id: string, input: Partial<MedicationLogInput>) =>
    api.patch<MedicationLog>(`/api/medications/log/${id}`, input),
  removeLog: (id: string) => api.delete<void>(`/api/medications/log/${id}`),
};
