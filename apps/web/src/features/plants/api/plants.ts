import type {
  BatchLedInput,
  BatchLedResponse,
  CreatePlantInput,
  CreatePlantLogInput,
  Plant,
  PlantDetail,
  PlantLog,
  PlantWithSummary,
  UpdatePlantInput,
  UpdatePlantLogInput,
} from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export const plantsApi = {
  list: (includeArchived = false) =>
    api.get<PlantWithSummary[]>(`/api/plants?includeArchived=${includeArchived}`),

  getById: (id: string) => api.get<PlantDetail>(`/api/plants/${id}`),

  create: (input: CreatePlantInput) => api.post<Plant>('/api/plants', input),

  update: (id: string, input: UpdatePlantInput) =>
    api.patch<Plant>(`/api/plants/${id}`, input),

  remove: (id: string) => api.delete<void>(`/api/plants/${id}`),

  createLog: (plantId: string, input: CreatePlantLogInput) =>
    api.post<PlantLog>(`/api/plants/${plantId}/logs`, input),

  updateLog: (plantId: string, logId: string, input: UpdatePlantLogInput) =>
    api.patch<PlantLog>(`/api/plants/${plantId}/logs/${logId}`, input),

  removeLog: (plantId: string, logId: string) =>
    api.delete<void>(`/api/plants/${plantId}/logs/${logId}`),

  batchToggleLed: (input: BatchLedInput) =>
    api.post<BatchLedResponse>('/api/plants/led/batch', input),

  uploadPhoto: (file: File) => {
    const formData = new FormData();
    formData.append('photo', file);
    return api.post<{ photoUrl: string }>('/api/plants/upload', formData);
  },
};
