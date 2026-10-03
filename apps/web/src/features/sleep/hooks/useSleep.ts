import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SleepLogInput } from '@health-tracker/shared';
import { sleepApi } from '../../../api';
import { queryKeys } from '../../../lib/query-keys';
import { useSubject } from '../../../contexts/SubjectContext';

export function useSleepLogs() {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: queryKeys.sleep(activeSubjectId),
    queryFn: () => sleepApi.list(activeSubjectId),
  });
}

export function useCreateSleepLog() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: (input: SleepLogInput & { subjectId?: string }) =>
      sleepApi.create({
        ...input,
        subjectId: input.subjectId ?? activeSubjectId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sleep'] });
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
      queryClient.invalidateQueries({ queryKey: ['sleep'] });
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
      queryClient.invalidateQueries({ queryKey: ['sleep'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
