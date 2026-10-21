// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import * as mealPlansHook from '../hooks/useMealPlans';
import { MealPlannerWeekView } from './MealPlannerWeekView';

vi.mock('../hooks/useMealPlans', () => ({
  useMealPlansWeek: vi.fn(),
  useConsumeMealPlan: vi.fn(),
  useCopyWeekMealPlans: vi.fn(),
  useUpsertMealPlan: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
  useDeleteMealPlan: vi.fn(() => ({ mutateAsync: vi.fn(), isPending: false })),
}));

vi.mock('../../recipes/hooks/useRecipes', () => ({
  useRecipes: vi.fn(() => ({ data: [], isLoading: false })),
}));

describe('MealPlannerWeekView Component', () => {
  const mockConsumeMutate = vi.fn();
  const mockCopyMutate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(mealPlansHook.useConsumeMealPlan).mockReturnValue({
      mutateAsync: mockConsumeMutate,
      isPending: false,
    } as any);
    vi.mocked(mealPlansHook.useCopyWeekMealPlans).mockReturnValue({
      mutateAsync: mockCopyMutate,
      isPending: false,
    } as any);
  });

  afterEach(() => {
    cleanup();
  });

  it('renders week navigation and copy button', () => {
    vi.mocked(mealPlansHook.useMealPlansWeek).mockReturnValue({
      data: [],
      isLoading: false,
    } as any);

    render(<MealPlannerWeekView />);

    expect(screen.getByText('Semana Atual')).toBeDefined();
    expect(screen.getByText('Copiar semana anterior')).toBeDefined();
  });

  it('triggers copy previous week when action button is clicked', async () => {
    vi.mocked(mealPlansHook.useMealPlansWeek).mockReturnValue({
      data: [],
      isLoading: false,
    } as any);

    vi.spyOn(window, 'confirm').mockReturnValue(true);

    render(<MealPlannerWeekView />);

    const copyBtn = screen.getByText('Copiar semana anterior');
    fireEvent.click(copyBtn);

    expect(mockCopyMutate).toHaveBeenCalled();
  });
});
