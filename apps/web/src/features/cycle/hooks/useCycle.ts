import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CycleLogInput } from '@health-tracker/shared';
import { cycleApi } from '../api/cycle';
import { queryKeys } from '../../../lib/query-keys';
import { useSubject } from '../../../contexts/SubjectContext';

export function useCycleLogs(range?: { startDate?: string; endDate?: string }) {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: queryKeys.cycle.logs(activeSubjectId, range),
    queryFn: () => cycleApi.list(activeSubjectId, range),
  });
}

export function useCyclePredictions() {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: queryKeys.cycle.predictions(activeSubjectId),
    queryFn: () => cycleApi.getPredictions(activeSubjectId),
  });
}

export function useSaveCycleLog() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: (input: CycleLogInput) =>
      cycleApi.upsert({
        ...input,
        subjectId: input.subjectId !== undefined ? input.subjectId : (activeSubjectId ?? null),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cycle'] });
    },
  });
}

export function useDeleteCycleLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => cycleApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cycle'] });
    },
  });
}
