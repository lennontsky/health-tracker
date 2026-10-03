import type {
  CalendarEvent,
  CalendarFeedItem,
  EventInput,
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
  update: (id: string, input: UpdateEventInput) =>
    api.patch<CalendarEvent>(`/api/events/${id}`, input),
  remove: (id: string) => api.delete<void>(`/api/events/${id}`),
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
