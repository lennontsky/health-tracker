import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SymptomInput, SymptomLogInput } from '@health-tracker/shared';
import { symptomsApi } from '../../../api';
import { queryKeys } from '../../../lib/query-keys';
import { useSubject } from '../../../contexts/SubjectContext';

export function useSymptoms() {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: queryKeys.symptoms(activeSubjectId),
    queryFn: () => symptomsApi.list(activeSubjectId),
  });
}

export function useSymptomLogs() {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: queryKeys.symptomLogs(activeSubjectId),
    queryFn: () => symptomsApi.listLogs(activeSubjectId),
  });
}

export function useCreateSymptom() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: (input: SymptomInput) =>
      symptomsApi.create({
        ...input,
        subjectId: input.subjectId ?? activeSubjectId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['symptoms'] });
    },
  });
}

export function useDeleteSymptom() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => symptomsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['symptoms'] });
    },
  });
}

export function useCreateSymptomLog() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: (input: SymptomLogInput) =>
      symptomsApi.createLog({
        ...input,
        subjectId: input.subjectId ?? activeSubjectId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['symptoms'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateSymptomLog() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: Partial<SymptomLogInput>;
    }) => {
      const fallbackSubjectId =
        activeSubjectId && activeSubjectId !== 'all' ? activeSubjectId : undefined;

      return symptomsApi.updateLog(id, {
        ...input,
        subjectId: input.subjectId ?? fallbackSubjectId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['symptoms'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteSymptomLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => symptomsApi.removeLog(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['symptoms'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
