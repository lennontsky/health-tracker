import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateListInput,
  CreateListItemInput,
  UpdateListInput,
  UpdateListItemInput,
} from '@health-tracker/shared';
import { listsApi } from '../api/lists';
import { queryKeys } from '../../../lib/query-keys';

export function useLists() {
  return useQuery({
    queryKey: queryKeys.lists,
    queryFn: () => listsApi.list(),
  });
}

export function useList(id: string) {
  return useQuery({
    queryKey: queryKeys.listDetail(id),
    queryFn: () => listsApi.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreateList() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateListInput) => listsApi.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.lists });
    },
  });
}

export function useUpdateList() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateListInput }) =>
      listsApi.update(id, input),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.lists });
      queryClient.invalidateQueries({ queryKey: queryKeys.listDetail(variables.id) });
    },
  });
}

export function useDeleteList() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => listsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.lists });
    },
  });
}

export function useCreateListItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ listId, input }: { listId: string; input: CreateListItemInput }) =>
      listsApi.createItem(listId, input),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.lists });
      queryClient.invalidateQueries({ queryKey: queryKeys.listDetail(variables.listId) });
    },
  });
}

export function useUpdateListItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      listId,
      itemId,
      input,
    }: {
      listId: string;
      itemId: string;
      input: UpdateListItemInput;
    }) => listsApi.updateItem(listId, itemId, input),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.lists });
      queryClient.invalidateQueries({ queryKey: queryKeys.listDetail(variables.listId) });
    },
  });
}

export function useDeleteListItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ listId, itemId }: { listId: string; itemId: string }) =>
      listsApi.removeItem(listId, itemId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.lists });
      queryClient.invalidateQueries({ queryKey: queryKeys.listDetail(variables.listId) });
    },
  });
}
