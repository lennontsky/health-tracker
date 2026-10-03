import type { DashboardResponse } from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export type DashboardRange = {
  startDate?: string;
  endDate?: string;
};

export const dashboardApi = {
  get: (range: DashboardRange = {}, subjectId?: string) => {
    const params = new URLSearchParams();
    if (range.startDate) params.set('startDate', range.startDate);
    if (range.endDate) params.set('endDate', range.endDate);
    if (subjectId) params.set('subjectId', subjectId);

    const query = params.toString();
    const path = query ? `/api/dashboard?${query}` : '/api/dashboard';

    return api.get<DashboardResponse>(path);
  },
};
