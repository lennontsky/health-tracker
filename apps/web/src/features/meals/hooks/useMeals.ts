import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MealInput } from '@health-tracker/shared';
import { mealsApi } from '../../../api';
import { queryKeys } from '../../../lib/query-keys';
import { useSubject } from '../../../contexts/SubjectContext';

export function useMeals(tag?: string) {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: queryKeys.meals(activeSubjectId, tag),
    queryFn: () => mealsApi.list(activeSubjectId, tag),
  });
}

export function useCreateMeal() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: ({ input, photo }: { input: MealInput; photo?: File | null }) =>
      mealsApi.create(
        {
          ...input,
          subjectId: input.subjectId ?? activeSubjectId,
        },
        photo,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meals'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateMeal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
      photo,
    }: {
      id: string;
      input: Partial<MealInput>;
      photo?: File | null;
    }) => mealsApi.update(id, input, photo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meals'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteMeal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => mealsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meals'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
