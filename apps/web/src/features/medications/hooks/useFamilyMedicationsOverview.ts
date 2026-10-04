import { useQuery } from '@tanstack/react-query';
import { medicationsApi } from '../api/medications';
import { queryKeys } from '../../../lib/query-keys';

export function useFamilyMedicationsOverview(date?: string) {
  return useQuery({
    queryKey: queryKeys.familyMedicationsOverview(date),
    queryFn: () => medicationsApi.getFamilyOverview({ date }),
  });
}
