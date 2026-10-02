import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MedicationInput, MedicationLogInput } from '@health-tracker/shared';
import { medicationsApi } from '../../../api';
import { queryKeys } from '../../../lib/query-keys';

export function useMedications() {
  return useQuery({
    queryKey: queryKeys.medications,
    queryFn: medicationsApi.list,
  });
}

export function useMedicationLogs() {
  return useQuery({
    queryKey: queryKeys.medicationLogs,
    queryFn: medicationsApi.listLogs,
  });
}

export function useCreateMedication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: MedicationInput) => medicationsApi.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.medications });
    },
  });
}

export function useUpdateMedication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<MedicationInput> }) =>
      medicationsApi.update(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.medications });
    },
  });
}

export function useDeleteMedication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => medicationsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.medications });
    },
  });
}

export function useCreateMedicationLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: MedicationLogInput) => medicationsApi.createLog(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.medicationLogs });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateMedicationLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: Partial<MedicationLogInput>;
    }) => medicationsApi.updateLog(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.medicationLogs });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteMedicationLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => medicationsApi.removeLog(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.medicationLogs });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
