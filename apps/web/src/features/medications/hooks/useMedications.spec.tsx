import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useMedications, useCreateMedicationLog } from './useMedications.js';
import { medicationsApi } from '../../../api/index.js';
import React from 'react';

vi.mock('../../../api/index.js', () => ({
  medicationsApi: {
    list: vi.fn(),
    createLog: vi.fn(),
  }
}));

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } }
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  React.createElement(QueryClientProvider, { client: queryClient }, children)
);

describe('useMedications hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryClient.clear();
  });

  it('should list medications', async () => {
    const mockMeds = [{ id: '1', name: 'Aspirin' }];
    vi.mocked(medicationsApi.list).mockResolvedValueOnce(mockMeds as any);

    const { result } = renderHook(() => useMedications(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(mockMeds);
    expect(medicationsApi.list).toHaveBeenCalledWith('00000000-0000-0000-0000-000000000001');
  });

  it('should create medication log and invalidate queries', async () => {
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const mockLog = { id: '2', medicationId: '1' };
    vi.mocked(medicationsApi.createLog).mockResolvedValueOnce(mockLog as any);

    const { result } = renderHook(() => useCreateMedicationLog(), { wrapper });

    result.current.mutate({ medicationId: '1', takenAt: new Date().toISOString() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(medicationsApi.createLog).toHaveBeenCalled();
    expect(invalidateSpy).toHaveBeenCalled();
  });
});
