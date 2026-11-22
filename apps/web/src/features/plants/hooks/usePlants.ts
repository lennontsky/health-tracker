import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  BatchLedInput,
  CreatePlantInput,
  CreatePlantLogInput,
  UpdatePlantInput,
  UpdatePlantLogInput,
} from '@health-tracker/shared';
import { plantsApi } from '../api/plants';
import { queryKeys } from '../../../lib/query-keys';

/**
 * Hooks TanStack Query para o módulo de Diário de Cultivo & Plantas.
 * As chaves nunca dependem de subjectId, pois o cultivo é compartilhado pela casa.
 */
export function usePlants(options?: { includeArchived?: boolean }) {
  const includeArchived = options?.includeArchived ?? false;
  return useQuery({
    queryKey: queryKeys.plants.all(includeArchived),
    queryFn: () => plantsApi.list(includeArchived),
  });
}

export function usePlantDetail(id: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.plants.detail(id ?? ''),
    queryFn: () => plantsApi.getById(id!),
    enabled: Boolean(id),
  });
}

function useInvalidatePlants() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ['plants'] });
}

export function useCreatePlant() {
  const invalidate = useInvalidatePlants();
  return useMutation({
    mutationFn: (input: CreatePlantInput) => plantsApi.create(input),
    onSuccess: invalidate,
  });
}

export function useUpdatePlant() {
  const invalidate = useInvalidatePlants();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdatePlantInput }) =>
      plantsApi.update(id, input),
    onSuccess: invalidate,
  });
}

export function useDeletePlant() {
  const invalidate = useInvalidatePlants();
  return useMutation({
    mutationFn: (id: string) => plantsApi.remove(id),
    onSuccess: invalidate,
  });
}

export function useCreatePlantLog() {
  const invalidate = useInvalidatePlants();
  return useMutation({
    mutationFn: ({ plantId, input }: { plantId: string; input: CreatePlantLogInput }) =>
      plantsApi.createLog(plantId, input),
    onSuccess: invalidate,
  });
}

export function useUpdatePlantLog() {
  const invalidate = useInvalidatePlants();
  return useMutation({
    mutationFn: ({
      plantId,
      logId,
      input,
    }: {
      plantId: string;
      logId: string;
      input: UpdatePlantLogInput;
    }) => plantsApi.updateLog(plantId, logId, input),
    onSuccess: invalidate,
  });
}

export function useDeletePlantLog() {
  const invalidate = useInvalidatePlants();
  return useMutation({
    mutationFn: ({ plantId, logId }: { plantId: string; logId: string }) =>
      plantsApi.removeLog(plantId, logId),
    onSuccess: invalidate,
  });
}

export function useBatchToggleLed() {
  const invalidate = useInvalidatePlants();
  return useMutation({
    mutationFn: (input: BatchLedInput) => plantsApi.batchToggleLed(input),
    onSuccess: invalidate,
  });
}

export function useUploadPlantPhoto() {
  return useMutation({
    mutationFn: (file: File) => plantsApi.uploadPhoto(file),
  });
}
