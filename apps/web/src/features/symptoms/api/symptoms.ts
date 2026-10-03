import type {
  Symptom,
  SymptomInput,
  SymptomLogInput,
  SymptomLogWithSymptom,
} from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export const symptomsApi = {
  list: (subjectId?: string) =>
    api.get<Symptom[]>(subjectId ? `/api/symptoms?subjectId=${subjectId}` : '/api/symptoms'),
  create: (input: SymptomInput) => api.post<Symptom>('/api/symptoms', input),
  update: (id: string, input: Partial<SymptomInput>) =>
    api.patch<Symptom>(`/api/symptoms/${id}`, input),
  remove: (id: string) => api.delete<void>(`/api/symptoms/${id}`),

  listLogs: (subjectId?: string) =>
    api.get<SymptomLogWithSymptom[]>(subjectId ? `/api/symptoms/log?subjectId=${subjectId}` : '/api/symptoms/log'),
  createLog: (input: SymptomLogInput) =>
    api.post<SymptomLogWithSymptom>('/api/symptoms/log', input),
  updateLog: (id: string, input: Partial<SymptomLogInput>) =>
    api.patch<SymptomLogWithSymptom>(`/api/symptoms/log/${id}`, input),
  removeLog: (id: string) => api.delete<void>(`/api/symptoms/log/${id}`),
};
