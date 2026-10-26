import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  EventInput,
  RecurrenceScope,
  TagInput,
  UpdateEventInput,
} from '@health-tracker/shared';
import { calendarApi, eventsApi, physicalActivitiesApi, tagsApi } from '../api';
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

export function useEvent(id: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.eventDetail(id ?? ''),
    queryFn: () => eventsApi.getById(id!),
    enabled: Boolean(id),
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
      queryClient.invalidateQueries({ queryKey: ['physical-activities'] });
      queryClient.invalidateQueries({ queryKey: ['lists'] });
    },
  });
}

export function useUpdateEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      input,
      scope,
    }: {
      id: string;
      input: UpdateEventInput;
      scope?: RecurrenceScope;
    }) => eventsApi.update(id, input, scope),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['physical-activities'] });
      queryClient.invalidateQueries({ queryKey: ['lists'] });
    },
  });
}

export function useDeleteEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (param: string | { id: string; scope?: RecurrenceScope; from?: string }) => {
      const id = typeof param === 'string' ? param : param.id;
      const scope = typeof param === 'string' ? undefined : param.scope;
      const from = typeof param === 'string' ? undefined : param.from;
      return eventsApi.remove(id, scope, from);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendar'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['daily-summary'] });
      queryClient.invalidateQueries({ queryKey: ['physical-activities'] });
      queryClient.invalidateQueries({ queryKey: ['lists'] });
    },
  });
}

export function useUploadEventPhoto() {
  return useMutation({
    mutationFn: (file: File) => eventsApi.uploadPhoto(file),
  });
}

export function usePhysicalActivitiesFeed() {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: queryKeys.physicalActivities.feed(activeSubjectId),
    queryFn: () => physicalActivitiesApi.getFeed(activeSubjectId),
  });
}

export function useWeeklyPhysicalActivityFrequency(date?: string) {
  const { activeSubjectId } = useSubject();
  return useQuery({
    queryKey: queryKeys.physicalActivities.weeklyFrequency(date, activeSubjectId),
    queryFn: () => physicalActivitiesApi.getWeeklyFrequency(date, activeSubjectId),
  });
}

export function useAddActivityReaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, emoji }: { eventId: string; emoji: string }) =>
      physicalActivitiesApi.addReaction(eventId, emoji),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['physical-activities'] });
    },
  });
}

export function useRemoveActivityReaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, emoji }: { eventId: string; emoji: string }) =>
      physicalActivitiesApi.removeReaction(eventId, emoji),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['physical-activities'] });
    },
  });
}
