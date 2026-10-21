import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  ConsumeMealPlanInput,
  CopyWeekMealPlanInput,
  CreateMealPlanInput,
  UpdateMealPlanInput,
} from '@health-tracker/shared';
import { mealPlansApi } from '../api/meal-plans';
import { queryKeys } from '../../../lib/query-keys';

export function useMealPlansWeek(startDate: string, endDate: string) {
  return useQuery({
    queryKey: queryKeys.mealPlans(startDate, endDate),
    queryFn: () => mealPlansApi.list(startDate, endDate),
    enabled: Boolean(startDate && endDate),
  });
}

export function useUpsertMealPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateMealPlanInput) => mealPlansApi.upsert(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meal-plans'] });
    },
  });
}

export function useUpdateMealPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateMealPlanInput }) =>
      mealPlansApi.update(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meal-plans'] });
    },
  });
}

export function useDeleteMealPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => mealPlansApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meal-plans'] });
    },
  });
}

export function useCopyWeekMealPlans() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CopyWeekMealPlanInput) => mealPlansApi.copyWeek(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meal-plans'] });
    },
  });
}

export function useConsumeMealPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input?: ConsumeMealPlanInput }) =>
      mealPlansApi.consume(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meal-plans'] });
      queryClient.invalidateQueries({ queryKey: ['meals'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
