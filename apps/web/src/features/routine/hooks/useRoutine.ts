import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  ApplyRoutinePresetInput,
  RoutineBlockInput,
} from '@health-tracker/shared';
import { routineApi } from '../api/routine';
import { queryKeys } from '../../../lib/query-keys';
import { useSubject } from '../../../contexts/SubjectContext';

export function useRoutineBlocks() {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: queryKeys.routine(activeSubjectId),
    queryFn: () => routineApi.list(activeSubjectId),
  });
}

export function useRoutineSummary() {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: queryKeys.routineSummary(activeSubjectId),
    queryFn: () => routineApi.getSummary(activeSubjectId),
  });
}

export function useCreateRoutineBlock() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: (input: RoutineBlockInput) =>
      routineApi.create({
        ...input,
        subjectId: input.subjectId !== undefined ? input.subjectId : (activeSubjectId ?? null),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['routine'] });
    },
  });
}

export function useUpdateRoutineBlock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: RoutineBlockInput }) =>
      routineApi.update(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['routine'] });
    },
  });
}

export function useDeleteRoutineBlock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => routineApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['routine'] });
    },
  });
}

export function useApplyRoutinePreset() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: (presetId: ApplyRoutinePresetInput['presetId']) =>
      routineApi.applyPreset({
        presetId,
        subjectId: activeSubjectId ?? null,
        replaceExisting: true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['routine'] });
    },
  });
}
