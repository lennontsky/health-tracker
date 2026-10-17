// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { MealHistoryList } from './MealHistoryList';
import * as mealsHooks from '../hooks/useMeals';

vi.mock('../hooks/useMeals', () => ({
  useMeals: vi.fn(),
  useDeleteMeal: vi.fn().mockReturnValue({ mutate: vi.fn() }),
  useUpdateMeal: vi.fn().mockReturnValue({ mutate: vi.fn(), isPending: false }),
}));

describe('MealHistoryList Component with Items and Tags', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders loading state', () => {
    vi.mocked(mealsHooks.useMeals).mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
    } as any);

    render(<MealHistoryList />);
    expect(screen.getByText('Carregando histórico...')).toBeDefined();
  });

  it('renders empty state when no meals', () => {
    vi.mocked(mealsHooks.useMeals).mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
    } as any);

    render(<MealHistoryList />);
    expect(screen.getByText('Nenhuma refeição registrada ainda.')).toBeDefined();
  });

  it('renders meal list and displays items pills and tags', () => {
    const mockMeals = [
      {
        id: 'm1',
        category: 'lunch',
        description: 'Almoço em família',
        tags: ['Alta proteína', 'Leve'],
        eatenAt: new Date().toISOString(),
        items: [
          { id: 'it-1', mealId: 'm1', name: 'Panqueca de Aveia', amount: 1.5, unit: 'portion' },
          { id: 'it-2', mealId: 'm1', name: 'Suco de Uva', amount: 300, unit: 'ml' },
        ],
      },
      {
        id: 'm2',
        category: 'snack',
        description: 'Bolo de chocolate',
        tags: ['Doce / Sobremesa'],
        eatenAt: new Date().toISOString(),
        items: [],
      },
    ];

    vi.mocked(mealsHooks.useMeals).mockReturnValue({
      data: mockMeals,
      isLoading: false,
      isError: false,
    } as any);

    render(<MealHistoryList />);

    expect(screen.getByText('Almoço')).toBeDefined();
    expect(screen.getByText('Almoço em família')).toBeDefined();
    expect(screen.getByText(/Panqueca de Aveia • 1.5 portion/i)).toBeDefined();
    expect(screen.getByText(/Suco de Uva • 300 ml/i)).toBeDefined();
    expect(screen.getByText('Alta proteína')).toBeDefined();
    expect(screen.getByText('Leve')).toBeDefined();
    expect(screen.getByText('Doce / Sobremesa')).toBeDefined();

    // Clicar na tag para ativar filtro
    fireEvent.click(screen.getByText('Alta proteína'));
    expect(mealsHooks.useMeals).toHaveBeenCalledWith('Alta proteína');
  });
});
