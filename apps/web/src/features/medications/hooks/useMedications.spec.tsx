import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  useMedications,
  useCreateMedication,
  useUpdateMedication,
  useDeleteMedication,
  useCreateMedicationLog,
} from './useMedications.js';
import { medicationsApi } from '../../../api/index.js';
import React from 'react';

vi.mock('../../../api/index.js', () => ({
  medicationsApi: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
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

  it('should create medication and invalidate medications and daily-summary', async () => {
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const mockCreated = { id: '1', name: 'Paracetamol' };
    vi.mocked(medicationsApi.create).mockResolvedValueOnce(mockCreated as any);

    const { result } = renderHook(() => useCreateMedication(), { wrapper });

    result.current.mutate({
      name: 'Paracetamol',
      dosage: '500mg',
      frequency: 'daily',
      timeOfDay: ['08:00'],
      active: true,
    } as any);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(medicationsApi.create).toHaveBeenCalled();
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['medications'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['daily-summary'] });
  });

  it('should update medication and invalidate medications and daily-summary', async () => {
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const mockUpdated = { id: '1', name: 'Paracetamol', dosage: '750mg' };
    vi.mocked(medicationsApi.update).mockResolvedValueOnce(mockUpdated as any);

    const { result } = renderHook(() => useUpdateMedication(), { wrapper });

    result.current.mutate({ id: '1', input: { dosage: '750mg' } });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(medicationsApi.update).toHaveBeenCalledWith('1', { dosage: '750mg' });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['medications'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['daily-summary'] });
  });

  it('should delete medication and invalidate medications and daily-summary', async () => {
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    vi.mocked(medicationsApi.remove).mockResolvedValueOnce(undefined as any);

    const { result } = renderHook(() => useDeleteMedication(), { wrapper });

    result.current.mutate('1');

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(medicationsApi.remove).toHaveBeenCalledWith('1');
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['medications'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['daily-summary'] });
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
