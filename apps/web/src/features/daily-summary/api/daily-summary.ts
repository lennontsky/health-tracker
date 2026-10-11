import type { DailySummaryResponse } from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export type DailySummaryParams = {
  date?: string;
  tzOffset?: number;
  subjectId?: string;
  scope?: 'mine' | 'family';
};

export const dailySummaryApi = {
  get: (params: DailySummaryParams = {}) => {
    const searchParams = new URLSearchParams();
    if (params.date) searchParams.set('date', params.date);
    if (params.subjectId) searchParams.set('subjectId', params.subjectId);
    if (params.scope) searchParams.set('scope', params.scope);

    const tzOffset = params.tzOffset ?? new Date().getTimezoneOffset();
    searchParams.set('tzOffset', tzOffset.toString());

    return api.get<DailySummaryResponse>(`/api/daily-summary?${searchParams.toString()}`);
  },
};
