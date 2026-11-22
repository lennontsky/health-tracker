// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { PlantWithSummary } from '@health-tracker/shared';
import { PlantsPage } from './PlantsPage';
import * as plantsHooks from '../features/plants/hooks/usePlants';
import { SubjectProvider, useSubject } from '../contexts/SubjectContext';

vi.mock('../features/plants/hooks/usePlants', async () => {
  const actual = await vi.importActual<
    typeof import('../features/plants/hooks/usePlants')
  >('../features/plants/hooks/usePlants');
  return {
    ...actual,
    usePlants: vi.fn(),
    useBatchToggleLed: vi.fn(),
    useCreatePlantLog: vi.fn(),
    useDeletePlant: vi.fn(),
    useCreatePlant: vi.fn(),
    useUpdatePlant: vi.fn(),
    useUpdatePlantLog: vi.fn(),
    useUploadPlantPhoto: vi.fn(),
  };
});

function makePlant(overrides: Partial<PlantWithSummary> = {}): PlantWithSummary {
  const nowIso = new Date().toISOString();
  return {
    id: 'plant-1',
    userId: 'user-1',
    name: 'Hortelã',
    species: 'Mentha spicata',
    environment: 'indoor',
    startedAt: nowIso,
    coverPhotoUrl: null,
    phase: 'vegetative',
    phaseStartedAt: nowIso,
    photoperiod: '18/6',
    customPhotoperiod: null,
    ledOnTime: '06:00',
    ledOffTime: '00:00',
    notes: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    latestWateringLog: null,
    latestNutrientLog: null,
    latestLedLog: null,
    firstPhotoLog: null,
    latestPhotoLog: null,
    logsCount: 0,
    ...overrides,
  };
}

function SubjectSwitcherHelper() {
  const { activeSubjectId, setActiveSubjectId } = useSubject();
  return (
    <div>
      <span data-testid="subject-id">{activeSubjectId ?? 'default'}</span>
      <button
        type="button"
        onClick={() => setActiveSubjectId('dependent-child-123')}
      >
        Trocar Perfil
      </button>
    </div>
  );
}

describe('PlantsPage', () => {
  let queryClient: QueryClient;
  const mockBatchMutateAsync = vi.fn();
  const mockCreateLogMutateAsync = vi.fn();
  const mockDeleteMutateAsync = vi.fn();

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    localStorage.clear();
    vi.clearAllMocks();

    mockBatchMutateAsync.mockResolvedValue({
      action: 'led_on',
      loggedAt: new Date().toISOString(),
      updatedCount: 1,
      logs: [],
    });

    vi.mocked(plantsHooks.useBatchToggleLed).mockReturnValue({
      mutateAsync: mockBatchMutateAsync,
      isPending: false,
    } as any);
    vi.mocked(plantsHooks.useCreatePlantLog).mockReturnValue({
      mutateAsync: mockCreateLogMutateAsync,
      isPending: false,
    } as any);
    vi.mocked(plantsHooks.useDeletePlant).mockReturnValue({
      mutateAsync: mockDeleteMutateAsync,
      isPending: false,
    } as any);
    vi.mocked(plantsHooks.useCreatePlant).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as any);
    vi.mocked(plantsHooks.useUpdatePlant).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as any);
    vi.mocked(plantsHooks.useUpdatePlantLog).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as any);
    vi.mocked(plantsHooks.useUploadPlantPhoto).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as any);
  });

  afterEach(() => {
    cleanup();
  });

  const renderPage = (withSubjectSwitcher = false) =>
    render(
      <QueryClientProvider client={queryClient}>
        <SubjectProvider>
          {withSubjectSwitcher && <SubjectSwitcherHelper />}
          <PlantsPage />
        </SubjectProvider>
      </QueryClientProvider>,
    );

  it('exibe empty state acolhedor quando não há plantas e abre modal de nova planta', () => {
    vi.mocked(plantsHooks.usePlants).mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
    } as any);

    renderPage();

    expect(screen.getByText('Nenhuma planta cadastrada ainda')).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: 'Cadastrar Primeira Planta' }),
    );
    expect(screen.getByText('Nova Planta')).toBeTruthy();
  });

  it('abre modal de cuidado dinâmico e diálogo de confirmação ao excluir planta', async () => {
    const plant = makePlant();
    vi.mocked(plantsHooks.usePlants).mockReturnValue({
      data: [plant],
      isLoading: false,
      isError: false,
    } as any);
    mockDeleteMutateAsync.mockResolvedValue(undefined);

    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /\+ Rega/i }));
    expect(screen.getByText('Registrar Cuidado — Hortelã')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    fireEvent.click(screen.getByRole('button', { name: 'Excluir planta Hortelã' }));
    expect(screen.getByText('Excluir planta?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Excluir' }));

    await waitFor(() => {
      expect(mockDeleteMutateAsync).toHaveBeenCalledWith('plant-1');
    });
  });

  it('alterna filtro de arquivadas e executa ação em lote de LED Indoor', async () => {
    const plants = [makePlant()];
    vi.mocked(plantsHooks.usePlants).mockReturnValue({
      data: plants,
      isLoading: false,
      isError: false,
    } as any);

    renderPage();

    expect(screen.getByText('Hortelã')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Ligar LED \(Indoor\)/i }));
    await waitFor(() => {
      expect(mockBatchMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'led_on' }),
      );
    });
    expect(
      screen.getByText(/LED ligado em 1 planta\(s\) Indoor ativa\(s\)\./i),
    ).toBeTruthy();

    const checkbox = screen.getByLabelText('Exibir colhidas/arquivadas');
    fireEvent.click(checkbox);
    expect(vi.mocked(plantsHooks.usePlants)).toHaveBeenLastCalledWith({
      includeArchived: true,
    });
  });

  it('não oculta plantas da família ao alternar o perfil ativo no SubjectSelector', () => {
    const plants = [makePlant({ id: 'plant-shared', name: 'Alecrim da Casa' })];
    vi.mocked(plantsHooks.usePlants).mockReturnValue({
      data: plants,
      isLoading: false,
      isError: false,
    } as any);

    renderPage(true);

    expect(screen.getByText('Alecrim da Casa')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Trocar Perfil' }));

    expect(screen.getByTestId('subject-id').textContent).toBe('dependent-child-123');
    expect(screen.getByText('Alecrim da Casa')).toBeTruthy();
    // usePlants continua sendo consultado sem filtro de subjectId
    expect(vi.mocked(plantsHooks.usePlants)).toHaveBeenCalledWith({
      includeArchived: false,
    });
  });
});
