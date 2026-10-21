// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import * as mealPlansHook from '../hooks/useMealPlans';
import { TodayMealPlanCard } from './TodayMealPlanCard';

vi.mock('../hooks/useMealPlans', () => ({
  useMealPlansWeek: vi.fn(),
  useConsumeMealPlan: vi.fn(),
  useUpsertMealPlan: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  useDeleteMealPlan: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
}));

vi.mock('../../recipes/hooks/useRecipes', () => ({
  useRecipes: vi.fn(() => ({ data: [], isLoading: false })),
}));

describe('TodayMealPlanCard Component', () => {
  const mockConsumeMutate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(mealPlansHook.useConsumeMealPlan).mockReturnValue({
      mutateAsync: mockConsumeMutate,
      isPending: false,
    } as any);
  });

  afterEach(() => {
    cleanup();
  });

  it('renders loading state', () => {
    vi.mocked(mealPlansHook.useMealPlansWeek).mockReturnValue({
      data: [],
      isLoading: true,
    } as any);

    render(
      <MemoryRouter>
        <TodayMealPlanCard />
      </MemoryRouter>,
    );

    expect(screen.getByText('Cardápio de Hoje')).toBeDefined();
    expect(screen.getByText('Carregando cardápio...')).toBeDefined();
  });

  it('renders all 4 meal slots and allows 1-click consumption', () => {
    const mockPlans = [
      {
        id: 'plan-1',
        userId: 'u1',
        date: '2026-10-21',
        slot: 'breakfast',
        title: 'Tapioca com Queijo',
        recipeId: null,
        isConsumed: false,
        createdAt: '2026-10-21T07:00:00.000Z',
      },
      {
        id: 'plan-2',
        userId: 'u1',
        date: '2026-10-21',
        slot: 'lunch',
        title: 'Salmão Grelhado',
        recipeId: null,
        isConsumed: true,
        mealId: 'meal-1',
        createdAt: '2026-10-21T07:00:00.000Z',
      },
    ];

    vi.mocked(mealPlansHook.useMealPlansWeek).mockReturnValue({
      data: mockPlans,
      isLoading: false,
    } as any);

    render(
      <MemoryRouter>
        <TodayMealPlanCard />
      </MemoryRouter>,
    );

    expect(screen.getByText('Cardápio de Hoje')).toBeDefined();
    expect(screen.getByText('Tapioca com Queijo')).toBeDefined();
    expect(screen.getByText('Salmão Grelhado')).toBeDefined();
    expect(screen.getByText('1/2 consumidas')).toBeDefined();

    // 1-click consumption button for breakfast
    const consumeBtn = screen.getByText('Comi');
    fireEvent.click(consumeBtn);
    expect(mockConsumeMutate).toHaveBeenCalledWith({ id: 'plan-1' });
  });
});
