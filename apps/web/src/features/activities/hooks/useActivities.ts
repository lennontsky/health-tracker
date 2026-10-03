import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ActivityInput } from '@health-tracker/shared';
import { activitiesApi } from '../../../api';
import { queryKeys } from '../../../lib/query-keys';
import { useSubject } from '../../../contexts/SubjectContext';

export function useActivities() {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: queryKeys.activities(activeSubjectId),
    queryFn: () => activitiesApi.list(activeSubjectId),
  });
}

export function useCreateActivity() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: (input: ActivityInput) =>
      activitiesApi.create({
        ...input,
        subjectId: input.subjectId ?? activeSubjectId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activities'] });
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
      queryClient.invalidateQueries({ queryKey: ['activities'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
