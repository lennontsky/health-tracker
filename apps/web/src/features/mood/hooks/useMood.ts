import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MoodLogInput } from '@health-tracker/shared';
import { moodApi } from '../../../api';
import { queryKeys } from '../../../lib/query-keys';

export function useMoodLogs() {
  return useQuery({
    queryKey: queryKeys.mood,
    queryFn: moodApi.list,
  });
}

export function useCreateMoodLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: MoodLogInput) => moodApi.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.mood });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateMoodLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<MoodLogInput> }) =>
      moodApi.update(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.mood });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteMoodLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => moodApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.mood });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
