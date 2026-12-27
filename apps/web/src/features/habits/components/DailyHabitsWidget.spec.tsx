// @vitest-environment jsdom
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import { DailyHabitsWidget } from './DailyHabitsWidget';
import * as useHabitsModule from '../hooks/useHabits';

describe('DailyHabitsWidget', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  const mockHabits = [
    {
      id: 'habit-1',
      userId: 'user-1',
      name: 'Beber 2L de Água',
      frequency: 'daily' as const,
      targetCount: 1,
      ritual: 'anytime' as const,
      icon: '💧',
      isArchived: false,
      createdAt: new Date().toISOString(),
      isCompletedToday: true,
      todayCount: 1,
      currentStreak: 3,
      bestStreak: 5,
      completedDates: ['2026-10-20'],
      weeklyCompletionRate: 100,
    },
    {
      id: 'habit-2',
      userId: 'user-1',
      name: 'Meditar 10 Minutos',
      frequency: 'daily' as const,
      targetCount: 1,
      ritual: 'morning' as const,
      icon: '🧘',
      isArchived: false,
      createdAt: new Date().toISOString(),
      isCompletedToday: false,
      todayCount: 0,
      currentStreak: 0,
      bestStreak: 2,
      completedDates: [],
      weeklyCompletionRate: 0,
    },
  ];

  it('renders today habit summary with progress and habits list', () => {
    vi.spyOn(useHabitsModule, 'useHabitsTodaySummary').mockReturnValue({
      data: {
        totalHabits: 2,
        completedCount: 1,
        pendingCount: 1,
        completionPercentage: 50,
        habits: mockHabits,
      },
      isLoading: false,
    } as any);

    vi.spyOn(useHabitsModule, 'useCheckInHabit').mockReturnValue({
      mutate: vi.fn(),
    } as any);

    vi.spyOn(useHabitsModule, 'useUndoCheckInHabit').mockReturnValue({
      mutate: vi.fn(),
    } as any);

    render(
      <BrowserRouter>
        <DailyHabitsWidget />
      </BrowserRouter>,
    );

    expect(screen.getByText(/Hábitos e Rituais de Hoje/i)).toBeDefined();
    expect(screen.getByText('1 de 2 concluídos')).toBeDefined();
    expect(screen.getByText('(50%)')).toBeDefined();
    expect(screen.getByText('Beber 2L de Água')).toBeDefined();
    expect(screen.getByText('Meditar 10 Minutos')).toBeDefined();
    expect(screen.getByText('3d')).toBeDefined();
  });

  it('triggers check-in when clicking incomplete habit', () => {
    const mockCheckInMutate = vi.fn();
    vi.spyOn(useHabitsModule, 'useHabitsTodaySummary').mockReturnValue({
      data: {
        totalHabits: 2,
        completedCount: 1,
        pendingCount: 1,
        completionPercentage: 50,
        habits: mockHabits,
      },
      isLoading: false,
    } as any);

    vi.spyOn(useHabitsModule, 'useCheckInHabit').mockReturnValue({
      mutate: mockCheckInMutate,
    } as any);

    vi.spyOn(useHabitsModule, 'useUndoCheckInHabit').mockReturnValue({
      mutate: vi.fn(),
    } as any);

    render(
      <BrowserRouter>
        <DailyHabitsWidget />
      </BrowserRouter>,
    );

    const meditarBtn = screen.getByRole('button', {
      name: /Marcar Meditar 10 Minutos/i,
    });
    fireEvent.click(meditarBtn);

    expect(mockCheckInMutate).toHaveBeenCalledWith(
      { id: 'habit-2' },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    );
  });

  it('filters habits by ritual when clicking tabs', () => {
    vi.spyOn(useHabitsModule, 'useHabitsTodaySummary').mockReturnValue({
      data: {
        totalHabits: 2,
        completedCount: 1,
        pendingCount: 1,
        completionPercentage: 50,
        habits: mockHabits,
      },
      isLoading: false,
    } as any);

    vi.spyOn(useHabitsModule, 'useCheckInHabit').mockReturnValue({
      mutate: vi.fn(),
    } as any);

    vi.spyOn(useHabitsModule, 'useUndoCheckInHabit').mockReturnValue({
      mutate: vi.fn(),
    } as any);

    render(
      <BrowserRouter>
        <DailyHabitsWidget />
      </BrowserRouter>,
    );

    // Click 'Manhã' filter
    const morningTab = screen.getByText('Manhã');
    fireEvent.click(morningTab);

    expect(screen.getByText('Meditar 10 Minutos')).toBeDefined();
    expect(screen.queryByText('Beber 2L de Água')).toBeNull();
  });
});
