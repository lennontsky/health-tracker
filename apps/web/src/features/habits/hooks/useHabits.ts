import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { HabitInput } from '@health-tracker/shared';
import { habitsApi } from '../api/habits';
import { queryKeys } from '../../../lib/query-keys';
import { useSubject } from '../../../contexts/SubjectContext';

export function useHabits(options?: { includeArchived?: boolean; date?: string }) {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: [...queryKeys.habits(activeSubjectId), options?.includeArchived ?? false, options?.date ?? 'today'],
    queryFn: () => habitsApi.list(activeSubjectId, options),
  });
}

export function useHabitsTodaySummary(date?: string) {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: queryKeys.habitsTodaySummary(activeSubjectId, date),
    queryFn: () => habitsApi.getTodaySummary(activeSubjectId, date),
  });
}

export function useCreateHabit() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: (input: HabitInput) =>
      habitsApi.create({
        ...input,
        subjectId: input.subjectId !== undefined ? input.subjectId : (activeSubjectId ?? null),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['habits'] });
    },
  });
}

export function useUpdateHabit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: HabitInput }) =>
      habitsApi.update(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['habits'] });
    },
  });
}

export function useDeleteHabit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => habitsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['habits'] });
    },
  });
}

export function useCheckInHabit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      completedDate,
      count,
      notes,
    }: {
      id: string;
      completedDate?: string;
      count?: number;
      notes?: string;
    }) => habitsApi.checkIn(id, { completedDate, count, notes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['habits'] });
    },
  });
}

export function useUndoCheckInHabit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      completedDate,
    }: {
      id: string;
      completedDate?: string;
    }) => habitsApi.undoCheckIn(id, completedDate),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['habits'] });
    },
  });
}
