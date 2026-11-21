import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DEFAULT_USER_ID,
  type CreateListInput,
  type CreateListItemInput,
  type UpdateListInput,
  type UpdateListItemInput,
} from '@health-tracker/shared';
import { listsApi } from '../api/lists';
import { queryKeys } from '../../../lib/query-keys';
import { useSubject } from '../../../contexts/SubjectContext';

function useEffectiveSubjectId() {
  const { activeSubjectId } = useSubject();
  return activeSubjectId || DEFAULT_USER_ID;
}

export function useLists(options?: { archived?: boolean }) {
  const effectiveSubjectId = useEffectiveSubjectId();
  const archived = options?.archived ?? false;
  return useQuery({
    queryKey: queryKeys.lists(effectiveSubjectId, archived),
    queryFn: () => listsApi.list({ subjectId: effectiveSubjectId, archived }),
  });
}

export function useEventLists(eventId?: string | null) {
  const effectiveSubjectId = useEffectiveSubjectId();
  return useQuery({
    queryKey: ['lists', { subjectId: effectiveSubjectId, eventId }],
    queryFn: () => listsApi.list({ subjectId: effectiveSubjectId, eventId: eventId || undefined }),
    enabled: Boolean(eventId),
  });
}

export function useList(id: string) {
  const effectiveSubjectId = useEffectiveSubjectId();
  return useQuery({
    queryKey: queryKeys.listDetail(id, effectiveSubjectId),
    queryFn: () => listsApi.getById(id, effectiveSubjectId),
    enabled: Boolean(id),
  });
}

export function useCreateList() {
  const queryClient = useQueryClient();
  const effectiveSubjectId = useEffectiveSubjectId();

  return useMutation({
    mutationFn: (input: CreateListInput) =>
      listsApi.create({
        ...input,
        subjectId: input.subjectId !== undefined ? input.subjectId : effectiveSubjectId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
    },
  });
}

export function useUpdateList() {
  const queryClient = useQueryClient();
  const effectiveSubjectId = useEffectiveSubjectId();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateListInput }) =>
      listsApi.update(id, input, effectiveSubjectId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.listDetail(variables.id, effectiveSubjectId) });
    },
  });
}

export function useDeleteList() {
  const queryClient = useQueryClient();
  const effectiveSubjectId = useEffectiveSubjectId();

  return useMutation({
    mutationFn: (id: string) => listsApi.remove(id, effectiveSubjectId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
    },
  });
}

export function useCreateListItem() {
  const queryClient = useQueryClient();
  const effectiveSubjectId = useEffectiveSubjectId();

  return useMutation({
    mutationFn: ({ listId, input }: { listId: string; input: CreateListItemInput }) =>
      listsApi.createItem(listId, input, effectiveSubjectId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.listDetail(variables.listId, effectiveSubjectId) });
    },
  });
}

export function useUpdateListItem() {
  const queryClient = useQueryClient();
  const effectiveSubjectId = useEffectiveSubjectId();

  return useMutation({
    mutationFn: ({
      listId,
      itemId,
      input,
    }: {
      listId: string;
      itemId: string;
      input: UpdateListItemInput;
    }) => listsApi.updateItem(listId, itemId, input, effectiveSubjectId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.listDetail(variables.listId, effectiveSubjectId) });
    },
  });
}

export function useDeleteListItem() {
  const queryClient = useQueryClient();
  const effectiveSubjectId = useEffectiveSubjectId();

  return useMutation({
    mutationFn: ({ listId, itemId }: { listId: string; itemId: string }) =>
      listsApi.removeItem(listId, itemId, effectiveSubjectId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.listDetail(variables.listId, effectiveSubjectId) });
    },
  });
}
