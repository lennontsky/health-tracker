// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { RecipeList } from './RecipeList';
import * as recipesHooks from '../hooks/useRecipes';

vi.mock('../hooks/useRecipes', () => ({
  useRecipes: vi.fn(),
  useDeleteRecipe: vi.fn().mockReturnValue({ mutate: vi.fn() }),
  useCreateRecipe: vi.fn().mockReturnValue({ mutate: vi.fn(), isPending: false }),
  useUpdateRecipe: vi.fn().mockReturnValue({ mutate: vi.fn(), isPending: false }),
}));

describe('RecipeList Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders loading state', () => {
    vi.mocked(recipesHooks.useRecipes).mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
    } as any);

    render(<RecipeList />);
    expect(screen.getByText('Carregando receitas...')).toBeDefined();
  });

  it('renders empty state when no recipes exist', () => {
    vi.mocked(recipesHooks.useRecipes).mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
    } as any);

    render(<RecipeList />);
    expect(screen.getByText('Nenhuma receita cadastrada ainda.')).toBeDefined();
  });

  it('renders recipes list with ingredients and servings', () => {
    const mockRecipes = [
      {
        id: 'r1',
        name: 'Panqueca de Aveia',
        description: 'Receita leve e saudável',
        instructions: 'Misture tudo e asse',
        servings: 2,
        createdAt: new Date().toISOString(),
        ingredients: [
          { id: 'i1', recipeId: 'r1', name: 'Banana', amount: 2, unit: 'unit' },
          { id: 'i2', recipeId: 'r1', name: 'Aveia', amount: 50, unit: 'g' },
        ],
      },
    ];

    vi.mocked(recipesHooks.useRecipes).mockReturnValue({
      data: mockRecipes,
      isLoading: false,
      isError: false,
    } as any);

    render(<RecipeList />);

    expect(screen.getByText('Panqueca de Aveia')).toBeDefined();
    expect(screen.getByText('2 porções')).toBeDefined();
    expect(screen.getByText('Receita leve e saudável')).toBeDefined();
    expect(screen.getByText('• Banana')).toBeDefined();
    expect(screen.getByText('2 unit')).toBeDefined();
  });

  it('filters recipes by search query', () => {
    const mockRecipes = [
      {
        id: 'r1',
        name: 'Panqueca de Aveia',
        servings: 2,
        ingredients: [{ id: 'i1', recipeId: 'r1', name: 'Banana', amount: 2, unit: 'unit' }],
      },
      {
        id: 'r2',
        name: 'Sopa de Legumes',
        servings: 4,
        ingredients: [{ id: 'i2', recipeId: 'r2', name: 'Cenoura', amount: 2, unit: 'unit' }],
      },
    ];

    vi.mocked(recipesHooks.useRecipes).mockReturnValue({
      data: mockRecipes,
      isLoading: false,
      isError: false,
    } as any);

    render(<RecipeList />);

    const searchInput = screen.getByPlaceholderText('Buscar receitas ou ingredientes...');
    fireEvent.change(searchInput, { target: { value: 'Sopa' } });

    expect(screen.queryByText('Panqueca de Aveia')).toBeNull();
    expect(screen.getByText('Sopa de Legumes')).toBeDefined();
  });
});
