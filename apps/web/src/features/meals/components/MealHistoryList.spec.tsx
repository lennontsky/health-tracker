// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MealHistoryList } from './MealHistoryList';
import * as useMealsModule from '../hooks/useMeals';

vi.mock('../hooks/useMeals', () => ({
  useMeals: vi.fn(),
  useDeleteMeal: vi.fn().mockReturnValue({ mutate: vi.fn() }),
  useUpdateMeal: vi.fn().mockReturnValue({ mutate: vi.fn() }),
}));

describe('MealHistoryList', () => {
  it('renders meal tags and allows filtering', () => {
    const mockMeals = [
      {
        id: '1',
        userId: 'u1',
        category: 'lunch',
        description: 'Frango com salada',
        tags: ['Alta proteína', 'Leve'],
        photoPath: null,
        eatenAt: new Date().toISOString(),
      },
      {
        id: '2',
        userId: 'u1',
        category: 'snack',
        description: 'Bolo de chocolate',
        tags: ['Doce / Sobremesa'],
        photoPath: null,
        eatenAt: new Date().toISOString(),
      },
    ];

    vi.mocked(useMealsModule.useMeals).mockReturnValue({
      data: mockMeals as any,
      isLoading: false,
      isError: false,
    } as any);

    render(<MealHistoryList />);

    expect(screen.getByText('Frango com salada')).toBeDefined();
    expect(screen.getByText('Alta proteína')).toBeDefined();
    expect(screen.getByText('Leve')).toBeDefined();
    expect(screen.getByText('Doce / Sobremesa')).toBeDefined();

    // Clicar na tag para ativar filtro
    fireEvent.click(screen.getByText('Alta proteína'));
    expect(useMealsModule.useMeals).toHaveBeenCalledWith('Alta proteína');
  });
});
