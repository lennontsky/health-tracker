import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SleepLogInput } from '@health-tracker/shared';
import { sleepApi } from '../../../api';
import { queryKeys } from '../../../lib/query-keys';

export function useSleepLogs() {
  return useQuery({
    queryKey: queryKeys.sleep,
    queryFn: sleepApi.list,
  });
}

export function useCreateSleepLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: SleepLogInput) => sleepApi.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sleep });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateSleepLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...input }: Partial<SleepLogInput> & { id: string }) =>
      sleepApi.update(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sleep });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteSleepLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => sleepApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sleep });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
