import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DEFAULT_USER_ID, type BiometricLogInput } from '@health-tracker/shared';
import { biometricsApi } from '../../../api';
import { queryKeys } from '../../../lib/query-keys';
import { useSubject } from '../../../contexts/SubjectContext';

export function useBiometrics(subjectIdOverride?: string) {
  const { activeSubjectId } = useSubject();
  const effectiveSubjectId = subjectIdOverride || activeSubjectId || DEFAULT_USER_ID;

  return useQuery({
    queryKey: queryKeys.biometrics(effectiveSubjectId),
    queryFn: () => biometricsApi.list(effectiveSubjectId),
  });
}

export function useCreateBiometricLog() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();
  const effectiveSubjectId = activeSubjectId || DEFAULT_USER_ID;

  return useMutation({
    mutationFn: (input: BiometricLogInput) =>
      biometricsApi.create({
        ...input,
        subjectId: input.subjectId ?? effectiveSubjectId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['biometrics'] });
    },
  });
}

export function useDeleteBiometricLog() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => biometricsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['biometrics'] });
    },
  });
}
