import type { BiometricLog, BiometricLogInput } from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export const biometricsApi = {
  list: (subjectId?: string) =>
    api.get<BiometricLog[]>(
      subjectId ? `/api/biometrics?subjectId=${subjectId}` : '/api/biometrics',
    ),
  create: (input: BiometricLogInput) =>
    api.post<BiometricLog>('/api/biometrics', input),
  remove: (id: string) => api.delete<void>(`/api/biometrics/${id}`),
};
