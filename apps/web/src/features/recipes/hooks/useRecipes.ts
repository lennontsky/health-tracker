import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateRecipeInput,
  Recipe,
  UpdateRecipeInput,
} from '@health-tracker/shared';
import { recipesApi } from '../api/recipes';
import { queryKeys } from '../../../lib/query-keys';

export function useRecipes() {
  return useQuery({
    queryKey: queryKeys.recipes(),
    queryFn: () => recipesApi.list(),
  });
}

export function useRecipe(id: string) {
  return useQuery({
    queryKey: queryKeys.recipeDetail(id),
    queryFn: () => recipesApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreateRecipe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateRecipeInput) => recipesApi.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.recipes() });
    },
  });
}

export function useUpdateRecipe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateRecipeInput }) =>
      recipesApi.update(id, input),
    onSuccess: (data: Recipe) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.recipes() });
      queryClient.invalidateQueries({ queryKey: queryKeys.recipeDetail(data.id) });
    },
  });
}

export function useDeleteRecipe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => recipesApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.recipes() });
    },
  });
}
