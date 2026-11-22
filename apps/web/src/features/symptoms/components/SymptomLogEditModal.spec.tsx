// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { SymptomLogWithSymptom } from '@health-tracker/shared';
import { SymptomLogEditModal } from './SymptomLogEditModal';
import { symptomsApi } from '../../../api';
import { useSubject } from '../../../contexts/SubjectContext';

vi.mock('../../../api', () => ({
  symptomsApi: {
    updateLog: vi.fn(),
  },
}));

vi.mock('../../../contexts/SubjectContext', () => ({
  useSubject: vi.fn(),
}));

describe('SymptomLogEditModal', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    vi.clearAllMocks();
    vi.mocked(symptomsApi.updateLog).mockResolvedValue({} as SymptomLogWithSymptom);
    vi.mocked(useSubject).mockReturnValue({
      activeSubjectId: '11111111-1111-1111-1111-111111111111',
      setActiveSubjectId: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
  });

  it('deve enviar o subjectId do próprio log ao editar sintoma de dependente', async () => {
    const onClose = vi.fn();
    const depSubjectId = '22222222-2222-2222-2222-222222222222';
    const log: SymptomLogWithSymptom = {
      id: 'c9bbc530-7914-4c7b-ac35-f9ed6eb55534',
      userId: '00000000-0000-0000-0000-000000000001',
      subjectId: depSubjectId,
      symptomId: '33333333-3333-3333-3333-333333333333',
      symptomName: 'Convulsão',
      intensity: 3,
      loggedAt: '2026-10-31T02:13:00.000Z',
      medicationLogId: null,
      notes: 'Episódio curto',
    };

    render(
      <QueryClientProvider client={queryClient}>
        <SymptomLogEditModal open onClose={onClose} log={log} />
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Salvar alterações/i }));

    await waitFor(() => {
      expect(symptomsApi.updateLog).toHaveBeenCalledWith(
        log.id,
        expect.objectContaining({
          subjectId: depSubjectId,
          symptomName: 'Convulsão',
          intensity: 3,
        }),
      );
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('deve usar activeSubjectId como fallback quando log.subjectId for null', async () => {
    const activeUuid = '44444444-4444-4444-4444-444444444444';
    vi.mocked(useSubject).mockReturnValue({
      activeSubjectId: activeUuid,
      setActiveSubjectId: vi.fn(),
    });

    const log: SymptomLogWithSymptom = {
      id: 'log-without-subject',
      userId: '00000000-0000-0000-0000-000000000001',
      subjectId: undefined,
      symptomId: 'sym-1',
      symptomName: 'Enxaqueca',
      intensity: 2,
      loggedAt: '2026-10-31T02:13:00.000Z',
      medicationLogId: null,
      notes: null,
    };

    render(
      <QueryClientProvider client={queryClient}>
        <SymptomLogEditModal open onClose={vi.fn()} log={log} />
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Salvar alterações/i }));

    await waitFor(() => {
      expect(symptomsApi.updateLog).toHaveBeenCalledWith(
        log.id,
        expect.objectContaining({
          subjectId: activeUuid,
          symptomName: 'Enxaqueca',
        }),
      );
    });
  });

  it('não deve enviar subjectId="all" quando a visão consolidada estiver ativa e log.subjectId for null', async () => {
    vi.mocked(useSubject).mockReturnValue({
      activeSubjectId: 'all',
      setActiveSubjectId: vi.fn(),
    });

    const log: SymptomLogWithSymptom = {
      id: 'log-all-view',
      userId: '00000000-0000-0000-0000-000000000001',
      subjectId: undefined,
      symptomId: 'sym-1',
      symptomName: 'Enxaqueca',
      intensity: 4,
      loggedAt: '2026-10-31T02:13:00.000Z',
      medicationLogId: null,
      notes: null,
    };

    render(
      <QueryClientProvider client={queryClient}>
        <SymptomLogEditModal open onClose={vi.fn()} log={log} />
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Salvar alterações/i }));

    await waitFor(() => {
      expect(symptomsApi.updateLog).toHaveBeenCalledWith(
        log.id,
        expect.objectContaining({
          subjectId: undefined,
          symptomName: 'Enxaqueca',
        }),
      );
    });
  });
});
