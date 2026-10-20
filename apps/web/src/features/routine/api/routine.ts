import type {
  ApplyRoutinePresetInput,
  RoutineBlock,
  RoutineBlockInput,
  RoutineSummary,
} from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export const routineApi = {
  list: (subjectId?: string) => {
    const params = new URLSearchParams();
    if (subjectId) params.set('subjectId', subjectId);
    const query = params.toString();
    return api.get<RoutineBlock[]>(query ? `/api/routine?${query}` : '/api/routine');
  },

  getSummary: (subjectId?: string) => {
    const params = new URLSearchParams();
    if (subjectId) params.set('subjectId', subjectId);
    const query = params.toString();
    return api.get<RoutineSummary>(query ? `/api/routine/summary?${query}` : '/api/routine/summary');
  },

  create: (input: RoutineBlockInput) => api.post<RoutineBlock>('/api/routine', input),

  update: (id: string, input: RoutineBlockInput) =>
    api.put<RoutineBlock>(`/api/routine/${id}`, input),

  remove: (id: string) => api.delete<void>(`/api/routine/${id}`),

  applyPreset: (input: ApplyRoutinePresetInput) =>
    api.post<RoutineBlock[]>('/api/routine/presets', input),
};
