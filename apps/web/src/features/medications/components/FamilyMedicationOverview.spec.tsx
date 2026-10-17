// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { FamilyMedicationOverview } from './FamilyMedicationOverview';
import * as familyHooks from '../hooks/useFamilyMedicationsOverview';
import * as medHooks from '../hooks/useMedications';

vi.mock('../hooks/useFamilyMedicationsOverview', () => ({
  useFamilyMedicationsOverview: vi.fn(),
}));

vi.mock('../hooks/useMedications', () => ({
  useCreateMedicationLog: vi.fn(),
}));

describe('FamilyMedicationOverview', () => {
  let queryClient: QueryClient;
  const mockMutate = vi.fn();

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();

    vi.mocked(medHooks.useCreateMedicationLog).mockReturnValue({
      mutate: mockMutate,
      isPending: false,
    } as any);
  });

  afterEach(() => {
    cleanup();
  });

  const renderComponent = () => {
    return render(
      <QueryClientProvider client={queryClient}>
        <FamilyMedicationOverview />
      </QueryClientProvider>,
    );
  };

  it('deve exibir mensagem de carregamento quando isLoading for true', () => {
    vi.mocked(familyHooks.useFamilyMedicationsOverview).mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
    } as any);

    renderComponent();

    expect(screen.getByText('Carregando visão familiar de medicamentos...')).toBeDefined();
  });

  it('deve exibir estado vazio quando a família não tiver membros cadastrados', () => {
    vi.mocked(familyHooks.useFamilyMedicationsOverview).mockReturnValue({
      data: { date: '2026-10-04', members: [] },
      isLoading: false,
      isError: false,
    } as any);

    renderComponent();

    expect(screen.getByText('Nenhum membro encontrado na família')).toBeDefined();
  });

  it('deve renderizar os cartões com progresso e permitir registrar tomada de remédio', () => {
    vi.mocked(familyHooks.useFamilyMedicationsOverview).mockReturnValue({
      data: {
        date: '2026-10-04',
        members: [
          {
            subjectId: 'user-1',
            subjectName: 'Eu Zinho',
            subjectType: 'member',
            totalDosesExpected: 1,
            totalDosesTaken: 1,
            allCompleted: true,
            medications: [
              {
                id: 'med-1',
                name: 'Vitamina C',
                dosage: '1000mg',
                scheduledTime: '08:00',
                dosesPerDay: 1,
                dosesTaken: 1,
                isCompleted: true,
              },
            ],
          },
          {
            subjectId: 'pet-1',
            subjectName: 'Pingado Zinho',
            subjectType: 'pet',
            totalDosesExpected: 1,
            totalDosesTaken: 0,
            allCompleted: false,
            medications: [
              {
                id: 'med-2',
                name: 'Antipulgas',
                dosage: '1 comprimido',
                scheduledTime: '12:00',
                dosesPerDay: 1,
                dosesTaken: 0,
                isCompleted: false,
              },
            ],
          },
        ],
      },
      isLoading: false,
      isError: false,
    } as any);

    renderComponent();

    expect(screen.getByText('Adesão Diária da Família')).toBeDefined();
    expect(screen.getByText('Eu Zinho')).toBeDefined();
    expect(screen.getByText('Pingado Zinho')).toBeDefined();
    expect(screen.getByText('100% Concluído')).toBeDefined();
    expect(screen.getByText('0/1 tomadas')).toBeDefined();

    const takeButton = screen.getByRole('button', { name: /Tomar/i });
    expect(takeButton).toBeDefined();

    fireEvent.click(takeButton);
    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        medicationId: 'med-2',
        subjectId: 'pet-1',
      }),
      expect.anything(),
    );
  });

  it('deve renderizar medicamentos de crise na seção de resgate e permitir registrar dose', () => {
    vi.mocked(familyHooks.useFamilyMedicationsOverview).mockReturnValue({
      data: {
        date: '2026-10-04',
        members: [
          {
            subjectId: 'user-1',
            subjectName: 'Eu Zinho',
            subjectType: 'member',
            totalDosesExpected: 0,
            totalDosesTaken: 0,
            allCompleted: true,
            medications: [
              {
                id: 'med-sos-1',
                name: 'Bombinha Salbutamol',
                dosage: '2 puffs',
                scheduledTime: '',
                dosesPerDay: 1,
                dosesTaken: 1,
                isCompleted: true,
                isAsNeeded: true,
              },
            ],
          },
        ],
      },
      isLoading: false,
      isError: false,
    } as any);

    renderComponent();

    expect(screen.getByText('Uso em crise / Resgate (Sob demanda)')).toBeDefined();
    expect(screen.getByText('Bombinha Salbutamol')).toBeDefined();
    expect(screen.getByText('1 tomada')).toBeDefined();

    const registerDoseBtn = screen.getByRole('button', { name: /Registrar dose/i });
    expect(registerDoseBtn).toBeDefined();

    fireEvent.click(registerDoseBtn);
    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        medicationId: 'med-sos-1',
        subjectId: 'user-1',
      }),
      expect.anything(),
    );
  });
});
