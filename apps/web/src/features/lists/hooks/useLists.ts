import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateListInput,
  CreateListItemInput,
  UpdateListInput,
  UpdateListItemInput,
} from '@health-tracker/shared';
import { listsApi } from '../api/lists';
import { queryKeys } from '../../../lib/query-keys';
import { useSubject } from '../../../contexts/SubjectContext';

export function useLists(options?: { archived?: boolean }) {
  const { activeSubjectId } = useSubject();
  const archived = options?.archived ?? false;
  return useQuery({
    queryKey: queryKeys.lists(activeSubjectId, archived),
    queryFn: () => listsApi.list({ subjectId: activeSubjectId, archived }),
  });
}

export function useEventLists(eventId?: string | null) {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: ['lists', { subjectId: activeSubjectId, eventId }],
    queryFn: () => listsApi.list({ subjectId: activeSubjectId, eventId: eventId || undefined }),
    enabled: Boolean(eventId),
  });
}

export function useList(id: string) {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: queryKeys.listDetail(id, activeSubjectId),
    queryFn: () => listsApi.getById(id, activeSubjectId),
    enabled: Boolean(id),
  });
}

export function useCreateList() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: (input: CreateListInput) =>
      listsApi.create({
        ...input,
        subjectId: input.subjectId !== undefined ? input.subjectId : (activeSubjectId ?? null),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
    },
  });
}

export function useUpdateList() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateListInput }) =>
      listsApi.update(id, input, activeSubjectId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.listDetail(variables.id, activeSubjectId) });
    },
  });
}

export function useDeleteList() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: (id: string) => listsApi.remove(id, activeSubjectId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
    },
  });
}

export function useCreateListItem() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: ({ listId, input }: { listId: string; input: CreateListItemInput }) =>
      listsApi.createItem(listId, input, activeSubjectId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.listDetail(variables.listId, activeSubjectId) });
    },
  });
}

export function useUpdateListItem() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: ({
      listId,
      itemId,
      input,
    }: {
      listId: string;
      itemId: string;
      input: UpdateListItemInput;
    }) => listsApi.updateItem(listId, itemId, input, activeSubjectId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.listDetail(variables.listId, activeSubjectId) });
    },
  });
}

export function useDeleteListItem() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: ({ listId, itemId }: { listId: string; itemId: string }) =>
      listsApi.removeItem(listId, itemId, activeSubjectId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.listDetail(variables.listId, activeSubjectId) });
    },
  });
}
