// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MedicationFormModal } from './MedicationFormModal';
import * as medHooks from '../hooks/useMedications';
import * as familyHooks from '../../family/hooks/useFamily';

vi.mock('../hooks/useMedications', () => ({
  useCreateMedication: vi.fn(),
  useUpdateMedication: vi.fn(),
}));

vi.mock('../../family/hooks/useFamily', () => ({
  useFamily: vi.fn(),
}));

vi.mock('../../../contexts/SubjectContext', () => ({
  useSubject: () => ({
    activeSubjectId: '00000000-0000-0000-0000-000000000001',
    setActiveSubjectId: vi.fn(),
  }),
}));

describe('MedicationFormModal', () => {
  let queryClient: QueryClient;
  const mockCreateMutate = vi.fn();
  const mockUpdateMutate = vi.fn();

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();

    vi.mocked(medHooks.useCreateMedication).mockReturnValue({
      mutate: mockCreateMutate,
      isPending: false,
      isError: false,
    } as any);

    vi.mocked(medHooks.useUpdateMedication).mockReturnValue({
      mutate: mockUpdateMutate,
      isPending: false,
      isError: false,
    } as any);

    vi.mocked(familyHooks.useFamily).mockReturnValue({
      data: {
        family: { id: 'fam-1', name: 'Família Teste' },
        members: [
          { id: '00000000-0000-0000-0000-000000000001', name: 'Eu Zinho' },
          { id: 'user-2', name: 'Amor Zinho' },
        ],
        dependents: [
          { id: 'dep-1', name: 'Bibi Zinho', type: 'child' },
        ],
      },
      isLoading: false,
    } as any);
  });

  afterEach(() => {
    cleanup();
  });

  it('deve renderizar formulário de novo medicamento com opções de pacientes', () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MedicationFormModal open={true} onClose={vi.fn()} />
      </QueryClientProvider>,
    );

    expect(screen.getByText('Novo medicamento')).toBeDefined();
    expect(screen.getByLabelText(/Paciente \/ Quem toma/i)).toBeDefined();
    expect(screen.getByText(/Eu Zinho \(Padrão\)/i)).toBeDefined();
    expect(screen.getByText(/Amor Zinho/i)).toBeDefined();
    expect(screen.getByText(/Bibi Zinho \(Criança\)/i)).toBeDefined();
  });

  it('deve submeter criação de medicamento com subjectId selecionado', () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MedicationFormModal open={true} onClose={vi.fn()} />
      </QueryClientProvider>,
    );

    fireEvent.change(screen.getByLabelText(/Nome/i), { target: { value: 'Paracetamol' } });
    fireEvent.change(screen.getByLabelText(/Dosagem/i), { target: { value: '500mg' } });
    fireEvent.change(screen.getByLabelText(/Paciente \/ Quem toma/i), { target: { value: 'user-2' } });

    fireEvent.click(screen.getByRole('button', { name: /Salvar/i }));

    expect(mockCreateMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Paracetamol',
        dosage: '500mg',
        subjectId: 'user-2',
      }),
      expect.any(Object),
    );
  });

  it('deve preencher campos e atualizar medicamento e paciente em modo de edição', () => {
    const existingMed = {
      id: 'med-123',
      name: 'Alenia',
      dosage: 'bombinha',
      scheduledTime: '08:00',
      dosesPerDay: 2,
      subjectId: '00000000-0000-0000-0000-000000000001',
      userId: '00000000-0000-0000-0000-000000000001',
      isAsNeeded: false,
      createdAt: '2026-10-04T00:00:00Z',
    };

    render(
      <QueryClientProvider client={queryClient}>
        <MedicationFormModal open={true} onClose={vi.fn()} medication={existingMed} />
      </QueryClientProvider>,
    );

    expect(screen.getByText('Editar medicamento')).toBeDefined();
    expect((screen.getByLabelText(/Nome/i) as HTMLInputElement).value).toBe('Alenia');

    // Altera o paciente de Eu Zinho para Amor Zinho
    fireEvent.change(screen.getByLabelText(/Paciente \/ Quem toma/i), { target: { value: 'user-2' } });

    fireEvent.click(screen.getByRole('button', { name: /Salvar/i }));

    expect(mockUpdateMutate).toHaveBeenCalledWith(
      {
        id: 'med-123',
        input: expect.objectContaining({
          name: 'Alenia',
          dosage: 'bombinha',
          subjectId: 'user-2',
        }),
      },
      expect.any(Object),
    );
  });

  it('deve submeter medicamento de crise / SOS quando o checkbox estiver marcado', () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MedicationFormModal open={true} onClose={vi.fn()} />
      </QueryClientProvider>,
    );

    fireEvent.change(screen.getByLabelText(/Nome/i), { target: { value: 'Dipirona' } });
    fireEvent.change(screen.getByLabelText(/Dosagem/i), { target: { value: '500mg' } });
    fireEvent.click(screen.getByLabelText(/Medicamento de crise \/ SOS/i));

    fireEvent.click(screen.getByRole('button', { name: /Salvar/i }));

    expect(mockCreateMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Dipirona',
        dosage: '500mg',
        isAsNeeded: true,
      }),
      expect.any(Object),
    );
  });
});
