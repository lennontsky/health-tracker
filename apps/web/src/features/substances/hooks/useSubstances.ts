import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SubstanceInput } from '@health-tracker/shared';
import { substancesApi } from '../api/substances';
import { queryKeys } from '../../../lib/query-keys';
import { useSubject } from '../../../contexts/SubjectContext';

export function useSubstanceLogs() {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: queryKeys.substances(activeSubjectId),
    queryFn: () => substancesApi.listLogs(activeSubjectId),
  });
}

export function useCreateSubstanceLog() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: (input: SubstanceInput) =>
      substancesApi.createLog({
        ...input,
        subjectId: input.subjectId ?? activeSubjectId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['substances'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
    },
  });
}

export function useUpdateSubstanceLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<SubstanceInput> }) =>
      substancesApi.updateLog(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['substances'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
    },
  });
}

export function useDeleteSubstanceLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => substancesApi.removeLog(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['substances'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
    },
  });
}
