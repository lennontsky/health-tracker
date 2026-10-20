// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { HabitCard } from './HabitCard';
import type { HabitWithProgress } from '@health-tracker/shared';

describe('HabitCard', () => {
  afterEach(() => {
    cleanup();
  });

  const mockHabit: HabitWithProgress = {
    id: 'habit-1',
    userId: 'user-1',
    name: 'Beber 2L de Água',
    description: 'Hidratação ao longo do dia',
    frequency: 'daily',
    targetDaysPerWeek: null,
    customDays: null,
    targetCount: 2,
    unit: 'litros',
    ritual: 'morning',
    icon: '💧',
    color: '#3B82F6',
    isArchived: false,
    createdAt: new Date().toISOString(),
    isCompletedToday: false,
    todayCount: 0,
    currentStreak: 4,
    bestStreak: 12,
    completedDates: ['2026-10-17', '2026-10-18', '2026-10-19'],
    weeklyCompletionRate: 85,
  };

  it('renders habit name, streak and ritual details', () => {
    render(
      <HabitCard
        habit={mockHabit}
        onCheckIn={vi.fn()}
        onUndoCheckIn={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText('Beber 2L de Água')).toBeDefined();
    expect(screen.getByText('4 dias')).toBeDefined();
    expect(screen.getByText('(Recorde: 12d)')).toBeDefined();
    expect(screen.getByText('85% sem')).toBeDefined();
    expect(screen.getByText(/Ritual Matinal/i)).toBeDefined();
  });

  it('calls onCheckIn when clicking the checkbox of an incomplete habit', () => {
    const handleCheckIn = vi.fn();
    render(
      <HabitCard
        habit={mockHabit}
        onCheckIn={handleCheckIn}
        onUndoCheckIn={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    const checkButton = screen.getByRole('button', {
      name: /Marcar Beber 2L de Água/i,
    });
    fireEvent.click(checkButton);

    expect(handleCheckIn).toHaveBeenCalledTimes(1);
    expect(handleCheckIn).toHaveBeenCalledWith('habit-1');
  });

  it('calls onUndoCheckIn when clicking the checkbox of a completed habit', () => {
    const handleUndoCheckIn = vi.fn();
    const completedHabit: HabitWithProgress = {
      ...mockHabit,
      isCompletedToday: true,
      todayCount: 2,
    };

    render(
      <HabitCard
        habit={completedHabit}
        onCheckIn={vi.fn()}
        onUndoCheckIn={handleUndoCheckIn}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    const checkButton = screen.getByRole('button', {
      name: /Desmarcar Beber 2L de Água/i,
    });
    fireEvent.click(checkButton);

    expect(handleUndoCheckIn).toHaveBeenCalledTimes(1);
    expect(handleUndoCheckIn).toHaveBeenCalledWith('habit-1');
  });
});
