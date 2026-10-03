// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { CalendarHeader } from './CalendarHeader';

describe('CalendarHeader', () => {
  afterEach(() => {
    cleanup();
  });

  const defaultProps = {
    currentDate: new Date('2026-10-03T12:00:00.000Z'),
    viewMode: 'month' as const,
    onViewModeChange: vi.fn(),
    onNavigatePrev: vi.fn(),
    onNavigateNext: vi.fn(),
    onNavigateToday: vi.fn(),
    onNewEvent: vi.fn(),
  };

  it('deve renderizar a navegação na visão mensal com o mês e ano formatados', () => {
    render(<CalendarHeader {...defaultProps} />);

    expect(screen.getByText(/outubro de 2026/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /hoje/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /novo evento/i })).toBeTruthy();
  });

  it('deve renderizar o padrão de semana com badge na visão semanal', () => {
    render(<CalendarHeader {...defaultProps} viewMode="week" />);

    // Semana de 3 de Outubro de 2026 (Semana 40)
    expect(screen.getByText(/semana 40/i)).toBeTruthy();
    expect(screen.getByText(/set\. – out\. 2026/i)).toBeTruthy();
  });

  it('deve disparar os callbacks de navegação ao clicar nos botões', () => {
    render(<CalendarHeader {...defaultProps} />);

    const prevButton = screen.getByTitle(/anterior/i);
    const nextButton = screen.getByTitle(/próximo/i);
    const todayButton = screen.getByRole('button', { name: /hoje/i });
    const newEventButton = screen.getByRole('button', { name: /novo evento/i });

    fireEvent.click(prevButton);
    expect(defaultProps.onNavigatePrev).toHaveBeenCalled();

    fireEvent.click(nextButton);
    expect(defaultProps.onNavigateNext).toHaveBeenCalled();

    fireEvent.click(todayButton);
    expect(defaultProps.onNavigateToday).toHaveBeenCalled();

    fireEvent.click(newEventButton);
    expect(defaultProps.onNewEvent).toHaveBeenCalled();
  });
});
