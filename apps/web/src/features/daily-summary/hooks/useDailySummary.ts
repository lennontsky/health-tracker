import { useQuery } from '@tanstack/react-query';
import { dailySummaryApi } from '../../../api';
import { queryKeys } from '../../../lib/query-keys';
import { useSubject } from '../../../contexts/SubjectContext';

export function useDailySummary(date?: string) {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: queryKeys.dailySummary(date, activeSubjectId),
    queryFn: () => dailySummaryApi.get({ date, subjectId: activeSubjectId }),
  });
}
