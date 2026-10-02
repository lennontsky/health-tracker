import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SymptomInput, SymptomLogInput } from '@health-tracker/shared';
import { symptomsApi } from '../../../api';
import { queryKeys } from '../../../lib/query-keys';

export function useSymptoms() {
  return useQuery({
    queryKey: queryKeys.symptoms,
    queryFn: symptomsApi.list,
  });
}

export function useSymptomLogs() {
  return useQuery({
    queryKey: queryKeys.symptomLogs,
    queryFn: symptomsApi.listLogs,
  });
}

export function useCreateSymptom() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: SymptomInput) => symptomsApi.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.symptoms });
    },
  });
}

export function useDeleteSymptom() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => symptomsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.symptoms });
    },
  });
}

export function useCreateSymptomLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: SymptomLogInput) => symptomsApi.createLog(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.symptomLogs });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateSymptomLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: Partial<SymptomLogInput>;
    }) => symptomsApi.updateLog(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.symptomLogs });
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
      queryClient.invalidateQueries({ queryKey: queryKeys.symptomLogs });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
