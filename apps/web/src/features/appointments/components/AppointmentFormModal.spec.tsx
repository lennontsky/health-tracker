// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppointmentFormModal } from './AppointmentFormModal';
import * as appointmentHooks from '../hooks/useAppointments';

vi.mock('../hooks/useAppointments', () => ({
  useAppointmentSpecialties: vi.fn(),
  useCreateAppointment: vi.fn(),
  useUpdateAppointment: vi.fn(),
  useUploadAppointmentAttachment: vi.fn(),
  useDeleteAppointmentAttachment: vi.fn(),
}));

describe('AppointmentFormModal', () => {
  let queryClient: QueryClient;
  const mockMutateAsyncCreate = vi.fn();
  const mockMutateAsyncUpdate = vi.fn();
  const mockOnClose = vi.fn();

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    vi.clearAllMocks();

    vi.mocked(appointmentHooks.useAppointmentSpecialties).mockReturnValue({
      data: ['Psiquiatria', 'Psicologia'],
    } as any);

    vi.mocked(appointmentHooks.useCreateAppointment).mockReturnValue({
      mutateAsync: mockMutateAsyncCreate,
      isPending: false,
    } as any);

    vi.mocked(appointmentHooks.useUpdateAppointment).mockReturnValue({
      mutateAsync: mockMutateAsyncUpdate,
      isPending: false,
    } as any);

    vi.mocked(appointmentHooks.useUploadAppointmentAttachment).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as any);

    vi.mocked(appointmentHooks.useDeleteAppointmentAttachment).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as any);
  });

  afterEach(() => {
    cleanup();
  });

  const renderComponent = (props: {
    open: boolean;
    onClose: () => void;
    appointment?: any;
  }) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <AppointmentFormModal {...props} />
      </QueryClientProvider>,
    );
  };

  it('deve iniciar com preset padrão de 60 minutos (1h) e exibir término previsto', () => {
    renderComponent({ open: true, onClose: mockOnClose });

    const btn1h = screen.getByRole('button', { name: '1h' });
    expect(btn1h.className).toContain('bg-indigo-600');
    expect(screen.getByText(/Término previsto:/i)).not.toBeNull();
  });

  it('deve recalcular o término dinamicamente ao selecionar outro preset', () => {
    renderComponent({ open: true, onClose: mockOnClose });

    const btn30m = screen.getByRole('button', { name: '30 min' });
    const btn1h = screen.getByRole('button', { name: '1h' });

    fireEvent.click(btn30m);

    expect(btn30m.className).toContain('bg-indigo-600');
    expect(btn1h.className).not.toContain('bg-indigo-600');
  });

  it('deve exibir o input de datetime-local quando selecionar a opção Personalizado', () => {
    renderComponent({ open: true, onClose: mockOnClose });

    expect(screen.queryByLabelText(/Data e hora de término/i)).toBeNull();

    const customBtn = screen.getByRole('button', { name: 'Personalizado' });
    fireEvent.click(customBtn);

    expect(customBtn.className).toContain('bg-indigo-600');
    expect(screen.getByLabelText(/Data e hora de término/i)).not.toBeNull();
  });

  it('deve bloquear a submissão e exibir erro se o término for menor ou igual ao início', async () => {
    renderComponent({ open: true, onClose: mockOnClose });

    fireEvent.change(screen.getByLabelText('Especialidade'), {
      target: { value: 'Psiquiatria' },
    });
    fireEvent.change(screen.getByLabelText('Profissional'), {
      target: { value: 'Dra. Ana' },
    });
    fireEvent.change(screen.getByLabelText('Data e hora da consulta'), {
      target: { value: '2026-10-04T10:00' },
    });

    // Seleciona Personalizado e define horário anterior ao início
    fireEvent.click(screen.getByRole('button', { name: 'Personalizado' }));
    const endTimeInput = screen.getByLabelText(/Data e hora de término/i);
    fireEvent.change(endTimeInput, { target: { value: '2026-10-04T09:00' } });

    fireEvent.click(screen.getByRole('button', { name: /salvar/i }));

    const errorMsg = await screen.findByText(
      /O horário de término deve ser posterior ao início da consulta/i,
    );
    expect(errorMsg).not.toBeNull();
    expect(mockMutateAsyncCreate).not.toHaveBeenCalled();
  });

  it('deve submeter a consulta com endTime calculado a partir do preset selecionado', async () => {
    mockMutateAsyncCreate.mockResolvedValueOnce({ appointment: { id: 'apt-1' } });

    renderComponent({ open: true, onClose: mockOnClose });

    fireEvent.change(screen.getByLabelText('Especialidade'), {
      target: { value: 'Cardiologia' },
    });
    fireEvent.change(screen.getByLabelText('Profissional'), {
      target: { value: 'Dr. Roberto' },
    });
    fireEvent.change(screen.getByLabelText('Data e hora da consulta'), {
      target: { value: '2026-10-04T10:00' },
    });

    // Seleciona preset de 45 min
    fireEvent.click(screen.getByRole('button', { name: '45 min' }));

    fireEvent.click(screen.getByRole('button', { name: /salvar/i }));

    await waitFor(() => {
      expect(mockMutateAsyncCreate).toHaveBeenCalledTimes(1);
      const callArg = mockMutateAsyncCreate.mock.calls[0][0];
      expect(callArg.specialty).toBe('Cardiologia');
      expect(callArg.professionalName).toBe('Dr. Roberto');
      expect(callArg.endTime).toBeDefined();
      expect(new Date(callArg.endTime).getTime()).toBeGreaterThan(
        new Date(callArg.appointmentAt).getTime(),
      );
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });
  });

  it('deve pré-selecionar o preset correspondente no modo de edição', () => {
    const existingAppointment = {
      id: 'apt-123',
      userId: 'user-1',
      specialty: 'Psiquiatria',
      professionalName: 'Dra. Julia',
      appointmentAt: '2026-10-04T10:00:00.000Z',
      endTime: '2026-10-04T10:30:00.000Z', // 30 minutos
      status: 'scheduled' as const,
      preNotes: null,
      postNotes: null,
      returnDate: null,
      createdAt: '2026-10-01T00:00:00.000Z',
    };

    renderComponent({
      open: true,
      onClose: mockOnClose,
      appointment: existingAppointment,
    });

    const btn30m = screen.getByRole('button', { name: '30 min' });
    expect(btn30m.className).toContain('bg-indigo-600');
  });

  it('deve pré-selecionar a opção Personalizado na edição se a duração não coincidir com presets', () => {
    const existingAppointment = {
      id: 'apt-123',
      userId: 'user-1',
      specialty: 'Psiquiatria',
      professionalName: 'Dra. Julia',
      appointmentAt: '2026-10-04T10:00:00.000Z',
      endTime: '2026-10-04T11:20:00.000Z', // 80 minutos (não é preset)
      status: 'scheduled' as const,
      preNotes: null,
      postNotes: null,
      returnDate: null,
      createdAt: '2026-10-01T00:00:00.000Z',
    };

    renderComponent({
      open: true,
      onClose: mockOnClose,
      appointment: existingAppointment,
    });

    const customBtn = screen.getByRole('button', { name: 'Personalizado' });
    expect(customBtn.className).toContain('bg-indigo-600');
    expect(screen.getByLabelText(/Data e hora de término/i)).not.toBeNull();
  });

  it('deve iniciar com visibilidade Pessoal por padrão e permitir alterar para Pública', async () => {
    renderComponent({ open: true, onClose: mockOnClose });

    const personalBtn = screen.getByRole('button', { name: /Pessoal/i });
    const publicBtn = screen.getByRole('button', { name: /Pública/i });

    expect(personalBtn.getAttribute('aria-pressed')).toBe('true');
    expect(publicBtn.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(publicBtn);

    expect(personalBtn.getAttribute('aria-pressed')).toBe('false');
    expect(publicBtn.getAttribute('aria-pressed')).toBe('true');

    fireEvent.change(screen.getByLabelText(/Especialidade/i), {
      target: { value: 'Pediatria' },
    });
    fireEvent.change(screen.getByLabelText(/Profissional/i), {
      target: { value: 'Dr. Lucas' },
    });

    const submitBtn = screen.getByRole('button', { name: /Salvar/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockMutateAsyncCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          specialty: 'Pediatria',
          professionalName: 'Dr. Lucas',
          visibility: 'public',
        }),
      );
    });
  });
});
