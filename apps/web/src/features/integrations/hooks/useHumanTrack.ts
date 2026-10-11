import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { HumanTrackConfig, TestHumanTrackInput } from '@health-tracker/shared';
import { integrationsApi } from '../api/integrations';

export const INTEGRATIONS_QUERY_KEY = ['integrations', 'humantrack'] as const;

export function useHumanTrackConfig() {
  return useQuery({
    queryKey: INTEGRATIONS_QUERY_KEY,
    queryFn: () => integrationsApi.getHumanTrackConfig(),
  });
}

export function useSaveHumanTrackConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (config: HumanTrackConfig) =>
      integrationsApi.saveHumanTrackConfig(config),
    onSuccess: (savedConfig) => {
      queryClient.setQueryData(INTEGRATIONS_QUERY_KEY, savedConfig);
      queryClient.invalidateQueries({ queryKey: INTEGRATIONS_QUERY_KEY });
    },
  });
}

export function useTestHumanTrack() {
  return useMutation({
    mutationFn: (input: TestHumanTrackInput) =>
      integrationsApi.testHumanTrack(input),
  });
}
