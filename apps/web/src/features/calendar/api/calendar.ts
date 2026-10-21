import type {
  CalendarEvent,
  CalendarFeedItem,
  EventInput,
  RecurrenceScope,
  Tag,
  TagInput,
  UpdateEventInput,
} from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export const tagsApi = {
  list: () => api.get<Tag[]>('/api/tags'),
  create: (input: TagInput) => api.post<Tag>('/api/tags', input),
  update: (id: string, input: Partial<TagInput>) => api.patch<Tag>(`/api/tags/${id}`, input),
  remove: (id: string) => api.delete<void>(`/api/tags/${id}`),
};

export const eventsApi = {
  list: (filters?: { startDate?: string; endDate?: string; subjectId?: string }) => {
    const params = new URLSearchParams();
    if (filters?.startDate) params.set('startDate', filters.startDate);
    if (filters?.endDate) params.set('endDate', filters.endDate);
    if (filters?.subjectId) params.set('subjectId', filters.subjectId);
    const qs = params.toString();
    return api.get<CalendarEvent[]>(qs ? `/api/events?${qs}` : '/api/events');
  },
  getById: (id: string) => api.get<CalendarEvent>(`/api/events/${id}`),
  create: (input: EventInput) =>
    api.post<{ event: CalendarEvent; draftAppointment: any | null }>('/api/events', input),
  update: (id: string, input: UpdateEventInput, scope?: RecurrenceScope) => {
    const qs = scope ? `?scope=${scope}` : '';
    return api.patch<CalendarEvent>(`/api/events/${id}${qs}`, {
      ...input,
      ...(scope ? { scope } : {}),
    });
  },
  remove: (id: string, scope?: RecurrenceScope, from?: string) => {
    const params = new URLSearchParams();
    if (scope) params.set('scope', scope);
    if (from) params.set('from', from);
    const qs = params.toString();
    return api.delete<void>(qs ? `/api/events/${id}?${qs}` : `/api/events/${id}`);
  },
  uploadPhoto: (file: File) => {
    const formData = new FormData();
    formData.append('photo', file);
    return api.post<{ photoUrl: string }>('/api/events/upload', formData);
  },
};

export const calendarApi = {
  getFeed: (filters?: { startDate?: string; endDate?: string; subjectId?: string }) => {
    const params = new URLSearchParams();
    if (filters?.startDate) params.set('startDate', filters.startDate);
    if (filters?.endDate) params.set('endDate', filters.endDate);
    if (filters?.subjectId) params.set('subjectId', filters.subjectId);
    const qs = params.toString();
    return api.get<CalendarFeedItem[]>(qs ? `/api/calendar?${qs}` : '/api/calendar');
  },
};

export const physicalActivitiesApi = {
  getFeed: (subjectId?: string) => {
    const params = new URLSearchParams();
    if (subjectId) params.set('subjectId', subjectId);
    const qs = params.toString();
    return api.get<import('@health-tracker/shared').PolaroidActivityPost[]>(
      qs ? `/api/events/physical-activities/feed?${qs}` : '/api/events/physical-activities/feed',
    );
  },
  getWeeklyFrequency: (date?: string, subjectId?: string) => {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (subjectId) params.set('subjectId', subjectId);
    const qs = params.toString();
    return api.get<import('@health-tracker/shared').ActivityWeeklyFrequency>(
      qs
        ? `/api/events/physical-activities/weekly-frequency?${qs}`
        : '/api/events/physical-activities/weekly-frequency',
    );
  },
  addReaction: (eventId: string, emoji: string) => {
    return api.post<import('@health-tracker/shared').ActivityReactionItem>(
      `/api/events/${eventId}/reactions`,
      { emoji },
    );
  },
  removeReaction: (eventId: string, emoji: string) => {
    return api.delete<void>(`/api/events/${eventId}/reactions`, {
      data: { emoji },
    });
  },
};
