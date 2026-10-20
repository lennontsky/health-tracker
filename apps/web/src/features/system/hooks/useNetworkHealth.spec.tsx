// @vitest-environment jsdom
import { renderHook, act, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { useNetworkHealth } from './useNetworkHealth';
import { api } from '../../../lib/api-client';

describe('useNetworkHealth', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  it('retorna isConnected: true quando a API responde com status ok', async () => {
    vi.spyOn(api, 'get').mockResolvedValueOnce({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: 50,
    });

    const { result } = renderHook(() => useNetworkHealth(), { wrapper });

    await waitFor(() => {
      expect(result.current.isConnected).toBe(true);
    });

    expect(result.current.status).toBe('connected');
    expect(result.current.data?.status).toBe('ok');
  });

  it('retorna status: "disconnected" e isConnected: false quando a chamada da API falha', async () => {
    vi.spyOn(api, 'get').mockRejectedValue(new Error('Connection failed'));

    const { result } = renderHook(() => useNetworkHealth(), { wrapper });

    await waitFor(() => {
      expect(result.current.status).toBe('disconnected');
    });

    expect(result.current.isConnected).toBe(false);
  });

  it('responde a eventos de offline e online da janela do navegador', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: 10,
    });

    const { result } = renderHook(() => useNetworkHealth(), { wrapper });

    await waitFor(() => {
      expect(result.current.isConnected).toBe(true);
    });

    act(() => {
      window.dispatchEvent(new Event('offline'));
    });

    expect(result.current.isConnected).toBe(false);
    expect(result.current.status).toBe('disconnected');

    act(() => {
      window.dispatchEvent(new Event('online'));
    });

    await waitFor(() => {
      expect(result.current.isConnected).toBe(true);
    });
  });
});
