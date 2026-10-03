import { useQuery } from '@tanstack/react-query';
import { dailySummaryApi } from '../../../api';
import { queryKeys } from '../../../lib/query-keys';

export function useDailySummary(date?: string) {
  return useQuery({
    queryKey: queryKeys.dailySummary(date),
    queryFn: () => dailySummaryApi.get({ date }),
  });
}

