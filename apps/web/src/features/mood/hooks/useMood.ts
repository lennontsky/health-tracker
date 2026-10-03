import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MoodLogInput } from '@health-tracker/shared';
import { moodApi } from '../../../api';
import { queryKeys } from '../../../lib/query-keys';
import { useSubject } from '../../../contexts/SubjectContext';

export function useMoodLogs() {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: queryKeys.mood(activeSubjectId),
    queryFn: () => moodApi.list(activeSubjectId),
  });
}

export function useCreateMoodLog() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: (input: MoodLogInput) =>
      moodApi.create({
        ...input,
        subjectId: input.subjectId ?? activeSubjectId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['mood'] });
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
      queryClient.invalidateQueries({ queryKey: ['mood'] });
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
      queryClient.invalidateQueries({ queryKey: ['mood'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
