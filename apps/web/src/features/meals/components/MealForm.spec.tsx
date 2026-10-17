// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MealForm } from './MealForm';
import * as mealsHooks from '../hooks/useMeals';
import * as recipesHooks from '../../recipes/hooks/useRecipes';

vi.mock('../hooks/useMeals', () => ({
  useCreateMeal: vi.fn(),
}));

vi.mock('../../recipes/hooks/useRecipes', () => ({
  useRecipes: vi.fn(),
}));

describe('MealForm Component with Items', () => {
  const mockCreateMutate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(mealsHooks.useCreateMeal).mockReturnValue({
      mutate: mockCreateMutate,
      isPending: false,
      isError: false,
    } as any);

    vi.mocked(recipesHooks.useRecipes).mockReturnValue({
      data: [
        {
          id: 'rec-1',
          name: 'Panqueca de Aveia',
          servings: 2,
          ingredients: [],
        },
      ],
      isLoading: false,
    } as any);
  });

  afterEach(() => {
    cleanup();
  });

  it('renders form fields and items section', () => {
    render(<MealForm />);

    expect(screen.getByLabelText(/Categoria/i)).toBeDefined();
    expect(screen.getByLabelText(/Descrição/i)).toBeDefined();
    expect(screen.getByText('Alimentos e Receitas Consumidas')).toBeDefined();
  });

  it('allows adding recipe from catalog with portions', () => {
    render(<MealForm />);

    const recipeSelect = screen.getByLabelText(/Vincular Receita/i);
    fireEvent.change(recipeSelect, { target: { value: 'rec-1' } });

    const addRecipeBtn = screen.getByText('Adicionar');
    fireEvent.click(addRecipeBtn);

    expect(screen.getByDisplayValue(/Panqueca de Aveia/i)).toBeDefined();
  });

  it('allows adding custom ingredient row and submitting', () => {
    render(<MealForm />);

    const descInput = screen.getByPlaceholderText('O que você comeu?');
    fireEvent.change(descInput, { target: { value: 'Lanche da tarde' } });

    const addCustomBtn = screen.getByText('+ Adicionar ingrediente / alimento avulso');
    fireEvent.click(addCustomBtn);

    const customInput = screen.getByPlaceholderText('Ex: Maçã, Pão, 1 porção...');
    fireEvent.change(customInput, { target: { value: 'Maçã Gala' } });

    const submitBtn = screen.getByText('Registrar refeição');
    fireEvent.click(submitBtn);

    expect(mockCreateMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        input: expect.objectContaining({
          description: 'Lanche da tarde',
          items: [
            expect.objectContaining({
              name: 'Maçã Gala',
              amount: 1,
              unit: 'unit',
            }),
          ],
        }),
      }),
      expect.any(Object),
    );
  });
});
