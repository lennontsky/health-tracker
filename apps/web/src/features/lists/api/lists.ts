import type {
  CreateListInput,
  CreateListItemInput,
  ListItemResponse,
  ListResponse,
  UpdateListInput,
  UpdateListItemInput,
} from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export const listsApi = {
  list: (params?: string | { subjectId?: string; eventId?: string; archived?: boolean }) => {
    const searchParams = new URLSearchParams();
    if (typeof params === 'string') {
      if (params) searchParams.set('subjectId', params);
    } else if (params) {
      if (params.subjectId) searchParams.set('subjectId', params.subjectId);
      if (params.eventId) searchParams.set('eventId', params.eventId);
      if (params.archived !== undefined) searchParams.set('archived', String(params.archived));
    }
    const query = searchParams.toString();
    return api.get<ListResponse[]>(query ? `/api/lists?${query}` : '/api/lists');
  },

  getById: (id: string, subjectId?: string) =>
    api.get<ListResponse>(subjectId ? `/api/lists/${id}?subjectId=${encodeURIComponent(subjectId)}` : `/api/lists/${id}`),

  create: (input: CreateListInput) => api.post<ListResponse>('/api/lists', input),

  update: (id: string, input: UpdateListInput, subjectId?: string) =>
    api.patch<ListResponse>(subjectId ? `/api/lists/${id}?subjectId=${encodeURIComponent(subjectId)}` : `/api/lists/${id}`, input),

  remove: (id: string, subjectId?: string) =>
    api.delete<void>(subjectId ? `/api/lists/${id}?subjectId=${encodeURIComponent(subjectId)}` : `/api/lists/${id}`),

  createItem: (listId: string, input: CreateListItemInput, subjectId?: string) =>
    api.post<ListItemResponse>(
      subjectId ? `/api/lists/${listId}/items?subjectId=${encodeURIComponent(subjectId)}` : `/api/lists/${listId}/items`,
      input,
    ),

  updateItem: (listId: string, itemId: string, input: UpdateListItemInput, subjectId?: string) =>
    api.patch<ListItemResponse>(
      subjectId ? `/api/lists/${listId}/items/${itemId}?subjectId=${encodeURIComponent(subjectId)}` : `/api/lists/${listId}/items/${itemId}`,
      input,
    ),

  removeItem: (listId: string, itemId: string, subjectId?: string) =>
    api.delete<void>(
      subjectId ? `/api/lists/${listId}/items/${itemId}?subjectId=${encodeURIComponent(subjectId)}` : `/api/lists/${listId}/items/${itemId}`,
    ),
};
