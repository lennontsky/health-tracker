// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { WeekView } from './WeekView';
import type { CalendarFeedItem } from '@health-tracker/shared';

describe('WeekView', () => {
  afterEach(() => {
    cleanup();
  });

  // Semana de 04/10/2026 (Dom) a 10/10/2026 (Sáb)
  const mockMultiDayEvent: CalendarFeedItem = {
    id: 'evt-multi-week-1',
    type: 'event',
    title: 'Congresso Médico',
    startTime: '2026-10-05T09:00:00.000Z', // Segunda
    endTime: '2026-10-08T18:00:00.000Z',   // Quinta
    isAllDay: false,
    tag: {
      id: 'tag-1',
      userId: 'u-1',
      name: 'Trabalho',
      color: '#8b5cf6',
      isSystem: false,
      createdAt: '2026-10-01T00:00:00.000Z',
    },
  };

  const mockTimedEvent: CalendarFeedItem = {
    id: 'evt-timed-1',
    type: 'event',
    title: 'Treino de Natação',
    startTime: '2026-10-06T10:00:00.000Z',
    endTime: '2026-10-06T11:00:00.000Z',
    isAllDay: false,
  };

  const defaultProps = {
    currentDate: new Date('2026-10-06T12:00:00.000Z'),
    feedItems: [mockMultiDayEvent, mockTimedEvent],
    onSelectTimeSlot: vi.fn(),
    onSelectItem: vi.fn(),
  };

  it('deve renderizar o evento multi-dia na seção superior como um card contínuo sem repetições de título ou setas', () => {
    render(<WeekView {...defaultProps} />);

    // O rótulo "Dia todo" deve estar visível
    expect(screen.getByText('Dia todo')).toBeTruthy();

    // Deve aparecer 1 vez como uma barra contínua abrangendo os dias
    const congressCard = screen.getByText('Congresso Médico');
    expect(congressCard).toBeTruthy();

    // Não deve conter setas ou indicadores
    expect(screen.queryByText('→')).toBeNull();
    expect(screen.queryByText('(fim)')).toBeNull();

    // Deve ter bordas arredondadas nas extremidades
    const container = congressCard.closest('div[style*="grid-column-start"]') || congressCard.parentElement;
    expect(container?.className).toContain('rounded-l-md');
    expect(container?.className).toContain('rounded-r-md');
  });

  it('deve renderizar eventos horários na grade e disparar onSelectItem', () => {
    render(<WeekView {...defaultProps} />);

    const timedItem = screen.getByText('Treino de Natação');
    expect(timedItem).toBeTruthy();

    fireEvent.click(timedItem);
    expect(defaultProps.onSelectItem).toHaveBeenCalledWith(mockTimedEvent);
  });

  it('deve disparar onSelectItem ao clicar na barra do evento multi-dia', () => {
    render(<WeekView {...defaultProps} />);

    const item = screen.getByText('Congresso Médico');
    fireEvent.click(item);
    expect(defaultProps.onSelectItem).toHaveBeenCalledWith(mockMultiDayEvent);
  });

  it('deve exibir o ícone de repetição na grade de horários para evento recorrente', () => {
    const recurringTimed: CalendarFeedItem = {
      id: 'evt-timed-rec-1',
      type: 'event',
      title: 'Fisioterapia',
      startTime: '2026-10-06T14:00:00.000Z',
      endTime: '2026-10-06T15:00:00.000Z',
      isAllDay: false,
      isRecurring: true,
    };

    render(<WeekView {...defaultProps} feedItems={[recurringTimed]} />);

    expect(screen.getByText('Fisioterapia')).toBeTruthy();
    expect(screen.getByTestId('recurring-icon')).toBeTruthy();
  });

  it('deve exibir o ícone de repetição no cabeçalho multi-dia para evento recorrente', () => {
    const recurringHeader: CalendarFeedItem = {
      id: 'evt-head-rec-1',
      type: 'event',
      title: 'Plantão Semanal',
      startTime: '2026-10-05T00:00:00.000Z',
      endTime: '2026-10-07T00:00:00.000Z',
      isAllDay: true,
      isRecurring: true,
    };

    render(<WeekView {...defaultProps} feedItems={[recurringHeader]} />);

    expect(screen.getByText('Plantão Semanal')).toBeTruthy();
    expect(screen.getByTestId('recurring-icon')).toBeTruthy();
  });

  it('deve exibir emoji nos cards de eventos da semana (horário e dia inteiro)', () => {
    const timedWithEmoji: CalendarFeedItem = {
      id: 'evt-timed-emoji',
      type: 'event',
      title: 'Treino de Corrida',
      emoji: '🏃',
      startTime: '2026-10-06T07:00:00.000Z',
      endTime: '2026-10-06T08:00:00.000Z',
      isAllDay: false,
    };

    const headerWithEmoji: CalendarFeedItem = {
      id: 'evt-header-emoji',
      type: 'event',
      title: 'Viagem de Trabalho',
      emoji: '✈️',
      startTime: '2026-10-07T00:00:00.000Z',
      endTime: '2026-10-08T00:00:00.000Z',
      isAllDay: true,
    };

    render(<WeekView {...defaultProps} feedItems={[timedWithEmoji, headerWithEmoji]} />);

    const emojis = screen.getAllByTestId('event-emoji');
    expect(emojis).toHaveLength(2);
    expect(emojis.some((e) => e.textContent === '🏃')).toBe(true);
    expect(emojis.some((e) => e.textContent === '✈️')).toBe(true);
  });
});
