// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { EventDetailPopover } from './EventDetailPopover';
import type { CalendarFeedItem } from '@health-tracker/shared';

vi.mock('react-router-dom', () => ({
  useNavigate: () => vi.fn(),
}));

vi.mock('../../hooks/use-calendar', () => ({
  useDeleteEvent: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateEvent: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

vi.mock('../../features/appointments/hooks/useAppointments', () => ({
  useDeleteAppointment: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateAppointment: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

describe('EventDetailPopover', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  const mockEvent: CalendarFeedItem = {
    id: 'evt-1',
    type: 'event',
    title: 'Treino de Corrida',
    description: '5km no parque',
    location: 'Parque Central',
    startTime: '2026-10-10T08:00:00.000Z',
    endTime: '2026-10-10T09:00:00.000Z',
    isAllDay: false,
  };

  const mockAppointment: CalendarFeedItem = {
    id: 'apt-1',
    type: 'appointment',
    title: 'Cardiologia - Dr. Roberto',
    description: 'Checkup anual de rotina',
    location: 'Consultório / Clínica',
    startTime: '2026-10-12T14:00:00.000Z',
    endTime: '2026-10-12T15:00:00.000Z',
    isAllDay: false,
    status: 'scheduled',
  };

  it('não deve renderizar quando open for false ou item for nulo', () => {
    const { container } = render(
      <EventDetailPopover
        item={null}
        open={false}
        onClose={vi.fn()}
        onEditEvent={vi.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('deve renderizar botão "Duplicar" ao lado de "Editar" para eventos comuns', () => {
    render(
      <EventDetailPopover
        item={mockEvent}
        open={true}
        onClose={vi.fn()}
        onEditEvent={vi.fn()}
        onDuplicate={vi.fn()}
      />
    );

    expect(screen.getByText(/Treino de Corrida/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /duplicar/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /editar/i })).toBeTruthy();
  });

  it('deve renderizar botão "Duplicar" ao lado de "Ver em Consultas" para consultas médicas', () => {
    render(
      <EventDetailPopover
        item={mockAppointment}
        open={true}
        onClose={vi.fn()}
        onEditEvent={vi.fn()}
        onDuplicate={vi.fn()}
      />
    );

    expect(screen.getByText(/Cardiologia - Dr. Roberto/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /duplicar/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /ver em consultas/i })).toBeTruthy();
  });

  it('deve chamar onClose e onDuplicate com o item correto ao clicar em "Duplicar"', () => {
    const onClose = vi.fn();
    const onDuplicate = vi.fn();

    render(
      <EventDetailPopover
        item={mockEvent}
        open={true}
        onClose={onClose}
        onEditEvent={vi.fn()}
        onDuplicate={onDuplicate}
      />
    );

    const duplicateBtn = screen.getByRole('button', { name: /duplicar/i });
    fireEvent.click(duplicateBtn);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onDuplicate).toHaveBeenCalledTimes(1);
    expect(onDuplicate).toHaveBeenCalledWith(mockEvent);
  });

  it('deve renderizar detalhes de exercício quando presentes', () => {
    const mockExerciseEvent: CalendarFeedItem = {
      id: 'evt-ex-1',
      type: 'event',
      title: 'Pilates Reformer',
      startTime: '2026-10-15T09:00:00.000Z',
      endTime: '2026-10-15T10:00:00.000Z',
      isAllDay: false,
      activityCategoryId: 'pilates',
      durationMinutes: 50,
      photoUrl: '/uploads/events/reformer.jpg',
    };

    render(
      <EventDetailPopover
        item={mockExerciseEvent}
        open={true}
        onClose={vi.fn()}
        onEditEvent={vi.fn()}
      />
    );

    expect(screen.getByText('Treino / Atividade Física')).toBeTruthy();
    expect(screen.getByText('Pilates')).toBeTruthy();
    expect(screen.getByText(/50 minutos/)).toBeTruthy();
    const img = screen.getByRole('img', { name: /foto do treino/i }) as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('/uploads/events/reformer.jpg');
  });
});
