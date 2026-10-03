import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useMoodLogs, useCreateMoodLog } from './useMood.js';
import { moodApi } from '../../../api/index.js';
import React from 'react';

vi.mock('../../../api/index.js', () => ({
  moodApi: {
    list: vi.fn(),
    create: vi.fn(),
  }
}));

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } }
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  React.createElement(QueryClientProvider, { client: queryClient }, children)
);

describe('useMood hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryClient.clear();
  });

  it('should list mood logs', async () => {
    const mockLogs = [{ id: '1', score: 3 }];
    vi.mocked(moodApi.list).mockResolvedValueOnce(mockLogs as any);

    const { result } = renderHook(() => useMoodLogs(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(mockLogs);
    expect(moodApi.list).toHaveBeenCalled();
  });

  it('should create mood log and invalidate queries', async () => {
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const mockLog = { id: '2', score: 5, loggedAt: new Date().toISOString() };
    vi.mocked(moodApi.create).mockResolvedValueOnce(mockLog as any);

    const { result } = renderHook(() => useCreateMoodLog(), { wrapper });

    result.current.mutate({ score: 5, tags: [], loggedAt: new Date().toISOString() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(moodApi.create).toHaveBeenCalled();
    expect(invalidateSpy).toHaveBeenCalled();
  });
});
