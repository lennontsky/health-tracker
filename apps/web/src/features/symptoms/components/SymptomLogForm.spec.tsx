// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SymptomLogForm } from './SymptomLogForm';
import * as symptomHooks from '../hooks/useSymptoms';
import * as medHooks from '../../medications/hooks/useMedications';

vi.mock('../hooks/useSymptoms', () => ({
  useSymptoms: vi.fn(),
  useCreateSymptomLog: vi.fn(),
}));

vi.mock('../../medications/hooks/useMedications', () => ({
  useMedicationLogs: vi.fn(),
  useMedications: vi.fn(),
}));

describe('SymptomLogForm', () => {
  let queryClient: QueryClient;
  const mockCreateLogMutate = vi.fn();

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();

    vi.mocked(symptomHooks.useCreateSymptomLog).mockReturnValue({
      mutate: mockCreateLogMutate,
      isPending: false,
      isError: false,
    } as any);

    vi.mocked(medHooks.useMedicationLogs).mockReturnValue({
      data: [],
    } as any);

    vi.mocked(medHooks.useMedications).mockReturnValue({
      data: [],
    } as any);
  });

  afterEach(() => {
    cleanup();
  });

  it('deve auto-selecionar o primeiro sintoma disponível e habilitar o botão Registrar ocorrência', () => {
    vi.mocked(symptomHooks.useSymptoms).mockReturnValue({
      data: [
        { id: 'sym-1', name: 'Enxaqueca', subjectId: null },
        { id: 'sym-2', name: 'Tontura', subjectId: null },
      ],
    } as any);

    render(
      <QueryClientProvider client={queryClient}>
        <SymptomLogForm />
      </QueryClientProvider>,
    );

    const select = screen.getByLabelText(/Sintoma/i) as HTMLSelectElement;
    expect(select.value).toBe('Enxaqueca');

    const submitButton = screen.getByRole('button', { name: /Registrar ocorrência/i }) as HTMLButtonElement;
    expect(submitButton.disabled).toBe(false);

    fireEvent.click(submitButton);

    expect(mockCreateLogMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        symptomName: 'Enxaqueca',
        intensity: 3,
      }),
      expect.any(Object),
    );
  });

  it('deve sincronizar o sintoma selecionado ao mudar de perfil ou lista de sintomas', () => {
    vi.mocked(symptomHooks.useSymptoms).mockReturnValue({
      data: [{ id: 'sym-1', name: 'Enxaqueca', subjectId: null }],
    } as any);

    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <SymptomLogForm />
      </QueryClientProvider>,
    );

    const select = screen.getByLabelText(/Sintoma/i) as HTMLSelectElement;
    expect(select.value).toBe('Enxaqueca');

    // Simula troca de perfil para um dependente com sintoma diferente
    vi.mocked(symptomHooks.useSymptoms).mockReturnValue({
      data: [{ id: 'sym-dep', name: 'Espasmo', subjectId: 'dep-1' }],
    } as any);

    rerender(
      <QueryClientProvider client={queryClient}>
        <SymptomLogForm />
      </QueryClientProvider>,
    );

    expect(select.value).toBe('Espasmo');

    // Simula troca para um perfil sem sintomas cadastrados
    vi.mocked(symptomHooks.useSymptoms).mockReturnValue({
      data: [],
    } as any);

    rerender(
      <QueryClientProvider client={queryClient}>
        <SymptomLogForm />
      </QueryClientProvider>,
    );

    expect(select.value).toBe('');
    const submitButton = screen.getByRole('button', { name: /Registrar ocorrência/i }) as HTMLButtonElement;
    expect(submitButton.disabled).toBe(true);
  });

  it('deve atualizar o sintoma quando selectedSymptomName mudar externamente pelo catálogo', () => {
    vi.mocked(symptomHooks.useSymptoms).mockReturnValue({
      data: [
        { id: 'sym-1', name: 'Enxaqueca', subjectId: null },
        { id: 'sym-2', name: 'Tontura', subjectId: null },
      ],
    } as any);

    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <SymptomLogForm selectedSymptomName="Enxaqueca" />
      </QueryClientProvider>,
    );

    const select = screen.getByLabelText(/Sintoma/i) as HTMLSelectElement;
    expect(select.value).toBe('Enxaqueca');

    rerender(
      <QueryClientProvider client={queryClient}>
        <SymptomLogForm selectedSymptomName="Tontura" />
      </QueryClientProvider>,
    );

    expect(select.value).toBe('Tontura');
  });
});
