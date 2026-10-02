import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { MealInput } from '@health-tracker/shared';
import { mealsApi } from '../../../api';
import { queryKeys } from '../../../lib/query-keys';

export function useMeals() {
  return useQuery({
    queryKey: queryKeys.meals,
    queryFn: mealsApi.list,
  });
}

export function useCreateMeal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ input, photo }: { input: MealInput; photo?: File | null }) =>
      mealsApi.create(input, photo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.meals });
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
      queryClient.invalidateQueries({ queryKey: queryKeys.meals });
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
      queryClient.invalidateQueries({ queryKey: queryKeys.meals });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
