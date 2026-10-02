import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ActivityInput } from '@health-tracker/shared';
import { activitiesApi } from '../../../api';
import { queryKeys } from '../../../lib/query-keys';

export function useActivities() {
  return useQuery({
    queryKey: queryKeys.activities,
    queryFn: activitiesApi.list,
  });
}

export function useCreateActivity() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ActivityInput) => activitiesApi.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.activities });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteActivity() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => activitiesApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.activities });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

