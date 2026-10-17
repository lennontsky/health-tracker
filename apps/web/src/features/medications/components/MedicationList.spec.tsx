// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Medication, MedicationLog } from '@health-tracker/shared';
import { MedicationList } from './MedicationList';
import * as medHooks from '../hooks/useMedications';

vi.mock('../hooks/useMedications', () => ({
  useMedications: vi.fn(),
  useMedicationLogs: vi.fn(),
  useCreateMedicationLog: vi.fn(),
  useDeleteMedication: vi.fn(),
}));

vi.mock('./MedicationFormModal', () => ({
  MedicationFormModal: () => null,
}));

describe('MedicationList', () => {
  let queryClient: QueryClient;
  const mockCreateLogMutate = vi.fn();
  const mockDeleteMutate = vi.fn();

  const mockMedications: Medication[] = [
    {
      id: 'med-1',
      userId: 'user-1',
      subjectId: 'user-1',
      name: 'Losartana',
      dosage: '50mg',
      dosesPerDay: 1,
      scheduledTime: '08:00',
      isAsNeeded: false,
      createdAt: '2026-10-01T00:00:00.000Z',
    },
    {
      id: 'med-2',
      userId: 'user-1',
      subjectId: 'user-1',
      name: 'Metformina',
      dosage: '500mg',
      dosesPerDay: 2,
      scheduledTime: '12:00',
      isAsNeeded: false,
      createdAt: '2026-10-01T00:00:00.000Z',
    },
    {
      id: 'med-3',
      userId: 'user-1',
      subjectId: 'user-1',
      name: 'Dipirona',
      dosage: '500mg',
      dosesPerDay: 1,
      scheduledTime: '',
      isAsNeeded: true,
      createdAt: '2026-10-01T00:00:00.000Z',
    },
  ];

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();

    vi.mocked(medHooks.useCreateMedicationLog).mockReturnValue({
      mutate: mockCreateLogMutate,
      isPending: false,
    } as any);

    vi.mocked(medHooks.useDeleteMedication).mockReturnValue({
      mutate: mockDeleteMutate,
      isPending: false,
    } as any);
  });

  afterEach(() => {
    cleanup();
  });

  const renderComponent = () => {
    return render(
      <QueryClientProvider client={queryClient}>
        <MedicationList />
      </QueryClientProvider>,
    );
  };

  it('deve renderizar o botão "Tomei agora" quando o medicamento não tiver doses tomadas hoje', () => {
    vi.mocked(medHooks.useMedications).mockReturnValue({
      data: [mockMedications[0]],
      isLoading: false,
      isError: false,
    } as any);

    vi.mocked(medHooks.useMedicationLogs).mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
    } as any);

    renderComponent();

    expect(screen.getByRole('button', { name: /Tomei agora/i })).toBeDefined();
    expect(screen.queryByText('Concluído')).toBeNull();
  });

  it('deve substituir o botão pelo badge "Concluído" quando doses diárias forem atingidas hoje', () => {
    const todayLog: MedicationLog = {
      id: 'log-1',
      userId: 'user-1',
      subjectId: 'user-1',
      medicationId: 'med-1',
      takenAt: new Date().toISOString(),
      notes: null,
    };

    vi.mocked(medHooks.useMedications).mockReturnValue({
      data: [mockMedications[0]],
      isLoading: false,
      isError: false,
    } as any);

    vi.mocked(medHooks.useMedicationLogs).mockReturnValue({
      data: [todayLog],
      isLoading: false,
      isError: false,
    } as any);

    renderComponent();

    expect(screen.getByText('Concluído')).toBeDefined();
    expect(screen.queryByRole('button', { name: /Tomei agora/i })).toBeNull();
  });

  it('deve manter o botão "Tomei agora" quando apenas parte das doses diárias foi tomada hoje', () => {
    const singleLogForMed2: MedicationLog = {
      id: 'log-2',
      userId: 'user-1',
      subjectId: 'user-1',
      medicationId: 'med-2',
      takenAt: new Date().toISOString(),
      notes: null,
    };

    vi.mocked(medHooks.useMedications).mockReturnValue({
      data: [mockMedications[1]], // dosesPerDay = 2
      isLoading: false,
      isError: false,
    } as any);

    vi.mocked(medHooks.useMedicationLogs).mockReturnValue({
      data: [singleLogForMed2],
      isLoading: false,
      isError: false,
    } as any);

    renderComponent();

    expect(screen.getByRole('button', { name: /Tomei agora/i })).toBeDefined();
    expect(screen.queryByText('Concluído')).toBeNull();
  });

  it('deve ignorar tomadas de datas anteriores para o cálculo de conclusão de hoje', () => {
    const yesterdayLog: MedicationLog = {
      id: 'log-yesterday',
      userId: 'user-1',
      subjectId: 'user-1',
      medicationId: 'med-1',
      takenAt: '2020-01-01T10:00:00.000Z',
      notes: null,
    };

    vi.mocked(medHooks.useMedications).mockReturnValue({
      data: [mockMedications[0]],
      isLoading: false,
      isError: false,
    } as any);

    vi.mocked(medHooks.useMedicationLogs).mockReturnValue({
      data: [yesterdayLog],
      isLoading: false,
      isError: false,
    } as any);

    renderComponent();

    expect(screen.getByRole('button', { name: /Tomei agora/i })).toBeDefined();
    expect(screen.queryByText('Concluído')).toBeNull();
  });

  it('deve manter os botões de editar e excluir acessíveis mesmo quando o medicamento estiver concluído', () => {
    const todayLog: MedicationLog = {
      id: 'log-1',
      userId: 'user-1',
      subjectId: 'user-1',
      medicationId: 'med-1',
      takenAt: new Date().toISOString(),
      notes: null,
    };

    vi.mocked(medHooks.useMedications).mockReturnValue({
      data: [mockMedications[0]],
      isLoading: false,
      isError: false,
    } as any);

    vi.mocked(medHooks.useMedicationLogs).mockReturnValue({
      data: [todayLog],
      isLoading: false,
      isError: false,
    } as any);

    renderComponent();

    const editBtn = screen.getByRole('button', { name: /Editar medicamento/i });
    const deleteBtn = screen.getByRole('button', { name: /Remover medicamento/i });

    expect(editBtn).toBeDefined();
    expect(deleteBtn).toBeDefined();

    fireEvent.click(deleteBtn);
    expect(mockDeleteMutate).toHaveBeenCalledWith('med-1');
  });

  it('deve exibir o indicador de doses diárias e frequência para medicamentos de rotina', () => {
    vi.mocked(medHooks.useMedications).mockReturnValue({
      data: [mockMedications[1]], // Metformina: 2 doses/dia
      isLoading: false,
      isError: false,
    } as any);

    vi.mocked(medHooks.useMedicationLogs).mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
    } as any);

    renderComponent();

    expect(screen.getByText('0/2 doses')).toBeDefined();
    expect(screen.getByText(/2x ao dia/i)).toBeDefined();
  });

  it('deve exibir medicamentos de crise na seção SOS com badge e texto sob demanda', () => {
    vi.mocked(medHooks.useMedications).mockReturnValue({
      data: [mockMedications[0], mockMedications[2]], // Losartana (rotina) e Dipirona (crise)
      isLoading: false,
      isError: false,
    } as any);

    vi.mocked(medHooks.useMedicationLogs).mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
    } as any);

    renderComponent();

    expect(screen.getByText(/Uso contínuo \/ Rotina/i)).toBeDefined();
    expect(screen.getByText(/Uso em crise \/ SOS/i)).toBeDefined();
    expect(screen.getByText('SOS / Crise')).toBeDefined();
    expect(screen.getByText(/Uso sob demanda/i)).toBeDefined();
  });
});
