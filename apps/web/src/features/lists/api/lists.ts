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
  list: () => api.get<ListResponse[]>('/api/lists'),

  getById: (id: string) => api.get<ListResponse>(`/api/lists/${id}`),

  create: (input: CreateListInput) => api.post<ListResponse>('/api/lists', input),

  update: (id: string, input: UpdateListInput) =>
    api.patch<ListResponse>(`/api/lists/${id}`, input),

  remove: (id: string) => api.delete<void>(`/api/lists/${id}`),

  createItem: (listId: string, input: CreateListItemInput) =>
    api.post<ListItemResponse>(`/api/lists/${listId}/items`, input),

  updateItem: (listId: string, itemId: string, input: UpdateListItemInput) =>
    api.patch<ListItemResponse>(`/api/lists/${listId}/items/${itemId}`, input),

  removeItem: (listId: string, itemId: string) =>
    api.delete<void>(`/api/lists/${listId}/items/${itemId}`),
};
