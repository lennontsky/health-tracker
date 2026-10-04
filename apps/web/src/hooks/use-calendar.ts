import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  EventInput,
  TagInput,
  UpdateEventInput,
} from '@health-tracker/shared';
import { calendarApi, eventsApi, tagsApi } from '../api';
import { queryKeys } from '../lib/query-keys';
import { useSubject } from '../contexts/SubjectContext';

export function useTags() {
  return useQuery({
    queryKey: queryKeys.tags,
    queryFn: () => tagsApi.list(),
  });
}

export function useCreateTag() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TagInput) => tagsApi.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tags });
    },
  });
}

export function useCalendarFeed(filters?: { startDate?: string; endDate?: string }) {
  const { activeSubjectId } = useSubject();
  const effectiveFilters = {
    ...filters,
    subjectId: activeSubjectId,
  };

  return useQuery({
    queryKey: queryKeys.calendar(effectiveFilters),
    queryFn: () => calendarApi.getFeed(effectiveFilters),
  });
}

export function useEvents(filters?: { startDate?: string; endDate?: string }) {
  const { activeSubjectId } = useSubject();
  const effectiveFilters = {
    ...filters,
    subjectId: activeSubjectId,
  };

  return useQuery({
    queryKey: queryKeys.events(effectiveFilters),
    queryFn: () => eventsApi.list(effectiveFilters),
  });
}

export function useCreateEvent() {
  const queryClient = useQueryClient();
  const { activeSubjectId } = useSubject();

  return useMutation({
    mutationFn: (input: EventInput) =>
      eventsApi.create({
        ...input,
        subjectId: input.subjectId ?? activeSubjectId,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
    },
  });
}

export function useUpdateEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateEventInput }) =>
      eventsApi.update(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
    },
  });
}

export function useDeleteEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => eventsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
    },
  });
}
