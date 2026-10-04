import { useQuery } from '@tanstack/react-query';
import { dailySummaryApi } from '../../../api';
import { queryKeys } from '../../../lib/query-keys';
import { useSubject } from '../../../contexts/SubjectContext';

export function useDailySummary(date?: string, scope: 'mine' | 'family' = 'mine') {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: queryKeys.dailySummary(date, activeSubjectId, scope),
    queryFn: () => dailySummaryApi.get({ date, subjectId: activeSubjectId, scope }),
  });
}
