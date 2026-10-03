import { useQuery } from '@tanstack/react-query';
import { dashboardApi, type DashboardRange } from '../../../api';
import { queryKeys } from '../../../lib/query-keys';

export function useDashboard(range: DashboardRange = {}) {
  return useQuery({
    queryKey: queryKeys.dashboard(range),
    queryFn: () => dashboardApi.get(range),
  });
}
