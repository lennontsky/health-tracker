import type {
  UpdateHomePreferencesInput,
  UserHomePreferences,
} from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export const userPreferencesApi = {
  getHomePreferences: (subjectId?: string) => {
    const params = new URLSearchParams();
    if (subjectId) params.set('subjectId', subjectId);
    const query = params.toString();
    const path = query ? `/api/users/preferences/home?${query}` : '/api/users/preferences/home';
    return api.get<UserHomePreferences>(path);
  },
  updateHomePreferences: (input: UpdateHomePreferencesInput) => {
    return api.put<UserHomePreferences>('/api/users/preferences/home', input);
  },
};
