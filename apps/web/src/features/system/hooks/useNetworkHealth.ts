import { useEffect, useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/api-client';
import { queryKeys } from '../../../lib/query-keys';
import type { HealthCheckResponse } from '@health-tracker/shared';

export type NetworkStatus = 'connected' | 'disconnected' | 'checking';

export function useNetworkHealth() {
  const [isBrowserOnline, setIsBrowserOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  const {
    data,
    error,
    isError,
    isLoading,
    isFetching,
    refetch,
    dataUpdatedAt,
  } = useQuery<HealthCheckResponse>({
    queryKey: queryKeys.system.health,
    queryFn: () => api.get<HealthCheckResponse>('/api/health'),
    refetchInterval: (query) => (query.state.status === 'error' ? 10_000 : 30_000),
    refetchOnWindowFocus: true,
    retry: false,
    networkMode: 'always',
    staleTime: 15_000,
  });

  const handleOnline = useCallback(() => {
    setIsBrowserOnline(true);
    refetch();
  }, [refetch]);

  const handleOffline = useCallback(() => {
    setIsBrowserOnline(false);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [handleOnline, handleOffline]);

  const isConnected = isBrowserOnline && !isError && !!data && data.status === 'ok';

  const status: NetworkStatus = !isBrowserOnline || isError
    ? 'disconnected'
    : isFetching && !data
    ? 'checking'
    : 'connected';

  return {
    status,
    isConnected,
    isError,
    isChecking: isFetching || isLoading,
    error,
    data,
    lastCheckedAt: dataUpdatedAt ? new Date(dataUpdatedAt) : null,
    refetch,
  };
}
