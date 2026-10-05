// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { EventFormModal } from './EventFormModal';
import type { CalendarFeedItem } from '@health-tracker/shared';

const mockCreateEvent = vi.fn().mockResolvedValue({ id: 'new-id' });
const mockUpdateEvent = vi.fn().mockResolvedValue({ id: 'updated-id' });

vi.mock('../../hooks/use-calendar', () => ({
  useCreateEvent: () => ({ mutateAsync: mockCreateEvent, isPending: false }),
  useUpdateEvent: () => ({ mutateAsync: mockUpdateEvent, isPending: false }),
  useTags: () => ({ data: [], isLoading: false }),
  useCreateTag: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

describe('EventFormModal', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  const mockItemToDuplicate: CalendarFeedItem = {
    id: 'evt-original',
    type: 'event',
    title: 'Sessão de Fisioterapia',
    description: 'Exercícios para o ombro',
    location: 'Clínica Reab',
    startTime: '2026-10-15T10:00:00.000Z',
    endTime: '2026-10-15T11:00:00.000Z',
    isAllDay: false,
    tagId: 'tag-saude',
  };

  const mockAppointmentToDuplicate: CalendarFeedItem = {
    id: 'apt-original',
    type: 'appointment',
    title: 'Ortopedista - Dr. Carlos',
    description: 'Avaliação da coluna',
    location: 'Hospital Albert Einstein',
    startTime: '2026-10-20T15:00:00.000Z',
    endTime: '2026-10-20T16:00:00.000Z',
    isAllDay: false,
    originalItem: {
      id: 'apt-original',
      userId: 'user-1',
      specialty: 'Ortopedista',
      professionalName: 'Dr. Carlos',
      appointmentAt: '2026-10-20T15:00:00.000Z',
      status: 'scheduled',
      preNotes: 'Trazer exames anteriores de raio-x',
      postNotes: 'Retorno em 30 dias',
      returnDate: null,
      createdAt: '2026-10-01T00:00:00.000Z',
    },
  };

  it('deve pré-preencher título como "Cópia de [Título]" e campos herdados ao duplicar evento', () => {
    render(
      <EventFormModal
        open={true}
        onClose={vi.fn()}
        duplicateItem={mockItemToDuplicate}
      />
    );

    expect(screen.getByText('Duplicar Evento')).toBeTruthy();

    const titleInput = screen.getByPlaceholderText(/treino, reunião/i) as HTMLInputElement;
    expect(titleInput.value).toBe('Cópia de Sessão de Fisioterapia');

    const locationInput = screen.getByPlaceholderText(/consultório, academia/i) as HTMLInputElement;
    expect(locationInput.value).toBe('Clínica Reab');

    const descInput = screen.getByPlaceholderText(/anotações opcionais/i) as HTMLTextAreaElement;
    expect(descInput.value).toBe('Exercícios para o ombro');

    expect(screen.getByRole('button', { name: 'Criar Evento' })).toBeTruthy();
  });

  it('deve formatar notas de consulta médica na descrição ao duplicar consulta', () => {
    render(
      <EventFormModal
        open={true}
        onClose={vi.fn()}
        duplicateItem={mockAppointmentToDuplicate}
      />
    );

    expect(screen.getByText('Duplicar Evento')).toBeTruthy();

    const titleInput = screen.getByPlaceholderText(/treino, reunião/i) as HTMLInputElement;
    expect(titleInput.value).toBe('Cópia de Ortopedista - Dr. Carlos');

    const descInput = screen.getByPlaceholderText(/anotações opcionais/i) as HTMLTextAreaElement;
    expect(descInput.value).toContain('Trazer exames anteriores de raio-x');
    expect(descInput.value).toContain('Retorno em 30 dias');
  });

  it('deve chamar createEventMutation e não updateEvent ao salvar evento duplicado', async () => {
    const onClose = vi.fn();
    render(
      <EventFormModal
        open={true}
        onClose={onClose}
        duplicateItem={mockItemToDuplicate}
      />
    );

    const submitBtn = screen.getByRole('button', { name: 'Criar Evento' });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockCreateEvent).toHaveBeenCalledTimes(1);
      expect(mockUpdateEvent).not.toHaveBeenCalled();
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    const calledPayload = mockCreateEvent.mock.calls[0][0];
    expect(calledPayload.title).toBe('Cópia de Sessão de Fisioterapia');
    expect(calledPayload.location).toBe('Clínica Reab');
    expect(calledPayload.description).toBe('Exercícios para o ombro');
    expect(calledPayload.tagId).toBe('tag-saude');
  });
});
