import { useQuery } from '@tanstack/react-query';
import { dashboardApi, type DashboardRange } from '../../../api';
import { queryKeys } from '../../../lib/query-keys';
import { useSubject } from '../../../contexts/SubjectContext';

export function useDashboard(range: DashboardRange = {}) {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: queryKeys.dashboard(range, activeSubjectId),
    queryFn: () => dashboardApi.get(range, activeSubjectId),
  });
}
