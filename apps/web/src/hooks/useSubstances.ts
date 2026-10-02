import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SubstanceInput } from '@health-tracker/shared';
import { substancesApi } from '../api/substances';

export const queryKeys = {
  substanceLogs: ['substances', 'log'] as const,
};

export function useSubstanceLogs() {
  return useQuery({
    queryKey: queryKeys.substanceLogs,
    queryFn: substancesApi.listLogs,
  });
}

export function useCreateSubstanceLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: SubstanceInput) => substancesApi.createLog(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.substanceLogs });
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
      queryClient.invalidateQueries({ queryKey: queryKeys.substanceLogs });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
    },
  });
}
