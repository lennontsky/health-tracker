// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { MonthView } from './MonthView';
import type { CalendarFeedItem } from '@health-tracker/shared';

describe('MonthView', () => {
  afterEach(() => {
    cleanup();
  });

  const mockMultiDayEvent: CalendarFeedItem = {
    id: 'evt-multi-1',
    type: 'event',
    title: 'Viagem de Férias',
    description: 'Viagem em família',
    startTime: '2026-10-05T08:00:00.000Z',
    endTime: '2026-10-09T18:00:00.000Z',
    isAllDay: false,
    tag: {
      id: 'tag-1',
      userId: 'u-1',
      name: 'Lazer',
      color: '#3b82f6',
      isSystem: false,
      createdAt: '2026-10-01T00:00:00.000Z',
    },
  };

  const mockAcrossWeekEvent: CalendarFeedItem = {
    id: 'evt-across-1',
    type: 'event',
    title: 'Congresso Internacional',
    startTime: '2026-10-08T08:00:00.000Z', // Quinta
    endTime: '2026-10-14T18:00:00.000Z',   // Quarta da semana seguinte
    isAllDay: false,
  };

  const mockSingleDayEvent: CalendarFeedItem = {
    id: 'evt-single-1',
    type: 'event',
    title: 'Dentista',
    startTime: '2026-10-15T14:00:00.000Z',
    endTime: '2026-10-15T15:00:00.000Z',
    isAllDay: false,
  };

  const defaultProps = {
    currentDate: new Date('2026-10-01T12:00:00.000Z'),
    feedItems: [mockMultiDayEvent, mockSingleDayEvent],
    onSelectDay: vi.fn(),
    onSelectItem: vi.fn(),
  };

  it('deve renderizar o evento multi-dia como um card contínuo com título único e sem setas ou (fim)', () => {
    render(<MonthView {...defaultProps} />);

    // O título "Viagem de Férias" deve ser renderizado uma única vez para o bloco contínuo na semana
    const eventCard = screen.getByText('Viagem de Férias');
    expect(eventCard).toBeTruthy();

    // Não deve conter setas -> ou indicador (fim)
    expect(screen.queryByText('→')).toBeNull();
    expect(screen.queryByText('(fim)')).toBeNull();

    // Deve ter extremidades arredondadas (início e fim na mesma semana)
    const cardContainer = eventCard.closest('div[style*="grid-column-start"]') || eventCard.parentElement;
    expect(cardContainer?.className).toContain('rounded-l-md');
    expect(cardContainer?.className).toContain('rounded-r-md');
  });

  it('deve aplicar borda retangular na transição de semana (sábado sem arredondamento à direita, domingo sem arredondamento à esquerda)', () => {
    render(<MonthView {...defaultProps} feedItems={[mockAcrossWeekEvent]} />);

    const congressCards = screen.getAllByText('Congresso Internacional');
    // Deve haver 2 cards contínuos: um na semana 1 e outro na semana 2
    expect(congressCards).toHaveLength(2);

    const week1Card = congressCards[0].closest('div[style*="grid-column-start"]') || congressCards[0].parentElement;
    const week2Card = congressCards[1].closest('div[style*="grid-column-start"]') || congressCards[1].parentElement;

    // Semana 1: começa quinta (rounded-l-md), termina sábado na borda (rounded-r-none)
    expect(week1Card?.className).toContain('rounded-l-md');
    expect(week1Card?.className).toContain('rounded-r-none');

    // Semana 2: continua domingo na borda (rounded-l-none), termina quarta (rounded-r-md)
    expect(week2Card?.className).toContain('rounded-l-none');
    expect(week2Card?.className).toContain('rounded-r-md');
  });

  it('deve chamar onSelectItem ao clicar na barra contínua do evento', () => {
    render(<MonthView {...defaultProps} />);

    const eventCard = screen.getByText('Viagem de Férias');
    fireEvent.click(eventCard);
    expect(defaultProps.onSelectItem).toHaveBeenCalledWith(mockMultiDayEvent);
  });

  it('deve chamar onSelectDay ao clicar na célula de um dia', () => {
    render(<MonthView {...defaultProps} />);

    const day20 = screen.getByText('20');
    fireEvent.click(day20.closest('.group')!);
    expect(defaultProps.onSelectDay).toHaveBeenCalled();
  });

  it('deve exibir o ícone de repetição quando o evento for recorrente', () => {
    const recurringEvent: CalendarFeedItem = {
      id: 'evt-rec-1',
      type: 'event',
      title: 'Academia',
      startTime: '2026-10-15T08:00:00.000Z',
      endTime: '2026-10-15T09:00:00.000Z',
      isAllDay: false,
      isRecurring: true,
    };

    render(<MonthView {...defaultProps} feedItems={[recurringEvent]} />);

    expect(screen.getByText('Academia')).toBeTruthy();
    expect(screen.getByTestId('recurring-icon')).toBeTruthy();
  });

  it('não deve exibir o ícone de repetição para eventos não recorrentes', () => {
    render(<MonthView {...defaultProps} feedItems={[mockSingleDayEvent]} />);

    expect(screen.getByText('Dentista')).toBeTruthy();
    expect(screen.queryByTestId('recurring-icon')).toBeNull();
  });

  it('deve exibir conta fixa com ícone de recibo, valor previsto e badge de status pendente/pago', () => {
    const recurringBill: CalendarFeedItem = {
      id: 'bill-1-2026-10',
      type: 'recurring_bill',
      title: 'Plano de Saúde',
      startTime: '2026-10-10T00:00:00.000Z',
      endTime: '2026-10-10T23:59:59.999Z',
      isAllDay: true,
      billDetails: {
        billId: 'b-1',
        expectedAmount: 45000,
        dueDay: 10,
        status: 'pending',
        monthYear: '2026-10',
      },
    };

    render(<MonthView {...defaultProps} feedItems={[recurringBill]} />);

    expect(screen.getByText(/Plano de Saúde · R\$\s*450,00/)).toBeTruthy();
    expect(screen.getByTestId('bill-icon')).toBeTruthy();
    expect(screen.getByTestId('bill-status-badge').textContent).toContain('Pendente');
  });

  it('deve marcar um X vermelho apenas nos dias anteriores a hoje e manter hoje/futuro sem X', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-15T12:00:00.000Z'));

    try {
      render(<MonthView {...defaultProps} feedItems={[]} />);

      // Na grade de outubro de 2026 (iniciando em 27/09/2026):
      // De 27/09 até 14/10 são 18 dias estritamente anteriores a 15/10
      const pastMarks = screen.getAllByTestId('past-day-x');
      expect(pastMarks).toHaveLength(18);

      // O dia 14 (ontem) deve ter o X vermelho
      const day14Cell = screen.getByText('14').closest('.group')!;
      expect(day14Cell.querySelector('[data-testid="past-day-x"]')).toBeTruthy();

      // O dia 15 (hoje) e o dia 16 (amanhã) NÃO devem ter o X vermelho
      const day15Cell = screen.getByText('15').closest('.group')!;
      const day16Cell = screen.getByText('16').closest('.group')!;
      expect(day15Cell.querySelector('[data-testid="past-day-x"]')).toBeNull();
      expect(day16Cell.querySelector('[data-testid="past-day-x"]')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('deve renderizar o emoji antes do título na pílula do mês quando o evento possuir emoji direto ou na tag', () => {
    const mockEventWithEmoji: CalendarFeedItem = {
      id: 'evt-emoji-med',
      type: 'event',
      title: 'Tomar Remédio',
      tag: {
        id: 'tag-med',
        userId: 'u-1',
        name: 'Saúde',
        color: '#10b981',
        emoji: '💊',
        isSystem: true,
        createdAt: '2026-10-01',
      },
      startTime: '2026-10-15T09:00:00.000Z',
      endTime: '2026-10-15T09:30:00.000Z',
      isAllDay: false,
    };

    render(<MonthView {...defaultProps} feedItems={[mockEventWithEmoji]} />);

    const emojiElement = screen.getByTestId('event-emoji');
    expect(emojiElement).toBeTruthy();
    expect(emojiElement.textContent).toBe('💊');
    expect(screen.getByText('Tomar Remédio')).toBeTruthy();
  });
});

