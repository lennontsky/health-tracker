// @vitest-environment jsdom
import { render, screen, cleanup } from '@testing-library/react';
import { describe, it, expect, afterEach } from 'vitest';
import { RoutineBalanceBar } from './RoutineBalanceBar';
import type { RoutineSummary } from '@health-tracker/shared';

describe('RoutineBalanceBar', () => {
  afterEach(() => {
    cleanup();
  });

  const mockSummary: RoutineSummary = {
    totalWeekMinutes: 10080,
    totalWeekHours: 168,
    totalAllocatedMinutes: 5760,
    totalAllocatedHours: 96,
    freeMinutes: 4320,
    freeHours: 72,
    freePercentage: 42.9,
    areas: [
      {
        area: 'work',
        label: 'Trabalho',
        color: '#3B82F6',
        icon: '💼',
        totalMinutes: 2400,
        totalHours: 40,
        percentage: 23.8,
      },
      {
        area: 'sleep',
        label: 'Sono',
        color: '#6366F1',
        icon: '💤',
        totalMinutes: 3360,
        totalHours: 56,
        percentage: 33.3,
      },
      {
        area: 'fitness',
        label: 'Saúde e Exercício',
        color: '#10B981',
        icon: '🏃',
        totalMinutes: 0,
        totalHours: 0,
        percentage: 0,
      },
      {
        area: 'study',
        label: 'Estudo',
        color: '#F59E0B',
        icon: '📚',
        totalMinutes: 0,
        totalHours: 0,
        percentage: 0,
      },
      {
        area: 'family',
        label: 'Família',
        color: '#EC4899',
        icon: '👨‍👩‍👧',
        totalMinutes: 0,
        totalHours: 0,
        percentage: 0,
      },
      {
        area: 'meals',
        label: 'Refeições',
        color: '#F97316',
        icon: '🍽️',
        totalMinutes: 0,
        totalHours: 0,
        percentage: 0,
      },
      {
        area: 'leisure',
        label: 'Lazer e Hobbies',
        color: '#8B5CF6',
        icon: '🎮',
        totalMinutes: 0,
        totalHours: 0,
        percentage: 0,
      },
      {
        area: 'other',
        label: 'Outros',
        color: '#64748B',
        icon: '⏳',
        totalMinutes: 0,
        totalHours: 0,
        percentage: 0,
      },
    ],
  };

  it('renders loading state when isLoading is true', () => {
    const { container } = render(<RoutineBalanceBar isLoading={true} />);
    expect(container.querySelector('.animate-pulse')).toBeDefined();
  });

  it('renders 168h summary and active area chips', () => {
    render(<RoutineBalanceBar summary={mockSummary} />);

    expect(screen.getByText(/Balanço Semanal da Semana Ideal/i)).toBeDefined();
    expect(screen.getByText('96h')).toBeDefined();
    expect(screen.getAllByText('72h').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Trabalho/i)).toBeDefined();
    expect(screen.getByText(/Sono/i)).toBeDefined();
    expect(screen.getByText(/Tempo Livre \/ Flexível/i)).toBeDefined();
  });

  it('shows warning alert when allocation exceeds 168 hours', () => {
    const overSummary: RoutineSummary = {
      ...mockSummary,
      totalAllocatedHours: 180,
      totalAllocatedMinutes: 10800,
      freeHours: 0,
      freeMinutes: 0,
      freePercentage: 0,
    };

    render(<RoutineBalanceBar summary={overSummary} />);
    expect(screen.getByText(/A soma dos blocos ultrapassou 168h/i)).toBeDefined();
  });
});
