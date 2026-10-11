import type { HumanTrackConfig, TestHumanTrackInput } from '@health-tracker/shared';
import { api } from '../../../lib/api-client';

export const integrationsApi = {
  getHumanTrackConfig: () =>
    api.get<HumanTrackConfig>('/api/integrations/humantrack'),
  saveHumanTrackConfig: (config: HumanTrackConfig) =>
    api.put<HumanTrackConfig>('/api/integrations/humantrack', config),
  testHumanTrack: (input: TestHumanTrackInput) =>
    api.post<{ success: boolean; message: string }>(
      '/api/integrations/humantrack/test',
      input,
    ),
};
