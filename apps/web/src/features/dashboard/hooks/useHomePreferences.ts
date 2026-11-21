import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DEFAULT_HOME_WIDGETS,
  HomeWidgetConfig,
  HomeWidgetId,
} from '@health-tracker/shared';
import { userPreferencesApi } from '../api/user-preferences';
import { queryKeys } from '../../../lib/query-keys';
import { useSubject } from '../../../contexts/SubjectContext';

export function useHomePreferences() {
  const { activeSubjectId } = useSubject();
  const queryClient = useQueryClient();

  const queryKey = queryKeys.userHomePreferences(activeSubjectId);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey,
    queryFn: () => userPreferencesApi.getHomePreferences(activeSubjectId),
  });

  const updateMutation = useMutation({
    mutationFn: (widgets: HomeWidgetConfig[]) =>
      userPreferencesApi.updateHomePreferences({
        widgets,
        subjectId: activeSubjectId,
      }),
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKey, saved);
      queryClient.invalidateQueries({
        queryKey: ['user-preferences', 'home'],
      });
    },
  });

  const widgets = useMemo<HomeWidgetConfig[]>(() => {
    if (!data?.widgets || data.widgets.length === 0) {
      return DEFAULT_HOME_WIDGETS;
    }
    return [...data.widgets].sort((a, b) => a.order - b.order);
  }, [data]);

  const visibleWidgetIds = useMemo<Set<HomeWidgetId>>(() => {
    return new Set(widgets.filter((w) => w.visible).map((w) => w.id));
  }, [widgets]);

  return {
    widgets,
    visibleWidgetIds,
    isLoading,
    isError,
    isSaving: updateMutation.isPending,
    savePreferences: updateMutation.mutateAsync,
    refetch,
  };
}
