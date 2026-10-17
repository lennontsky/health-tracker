import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DEFAULT_USER_ID, type MedicationInput, type MedicationLogInput } from '@health-tracker/shared';
import { medicationsApi } from '../../../api';
import { queryKeys } from '../../../lib/query-keys';
import { useSubject } from '../../../contexts/SubjectContext';

export function useMedications(subjectIdOverride?: string) {
  const { activeSubjectId } = useSubject();
  const effectiveSubjectId = subjectIdOverride || activeSubjectId || DEFAULT_USER_ID;
  return useQuery({
    queryKey: queryKeys.medications(effectiveSubjectId),
    queryFn: () => medicationsApi.list(effectiveSubjectId),
  });
}

export function useMedicationLogs(subjectIdOverride?: string) {
  const { activeSubjectId } = useSubject();
  const effectiveSubjectId = subjectIdOverride || activeSubjectId || DEFAULT_USER_ID;
  return useQuery({
    queryKey: queryKeys.medicationLogs(effectiveSubjectId),
    queryFn: () => medicationsApi.listLogs(effectiveSubjectId),
  });
}

export function useCreateMedication() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();
  const effectiveSubjectId = activeSubjectId || DEFAULT_USER_ID;

  return useMutation({
    mutationFn: (input: MedicationInput) =>
      medicationsApi.create({
        ...input,
        subjectId: input.subjectId ?? effectiveSubjectId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medications'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
    },
  });
}

export function useUpdateMedication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<MedicationInput> }) =>
      medicationsApi.update(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medications'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
    },
  });
}

export function useDeleteMedication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => medicationsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medications'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
    },
  });
}

export function useCreateMedicationLog() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();
  const effectiveSubjectId = activeSubjectId || DEFAULT_USER_ID;

  return useMutation({
    mutationFn: (input: MedicationLogInput) =>
      medicationsApi.createLog({
        ...input,
        subjectId: input.subjectId ?? effectiveSubjectId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medications'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateMedicationLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<MedicationLogInput> }) =>
      medicationsApi.updateLog(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medications'] });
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
      queryClient.invalidateQueries({ queryKey: ['medications'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export { useFamilyMedicationsOverview } from './useFamilyMedicationsOverview';

