// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { RecipeModal } from './RecipeModal';
import * as recipesHooks from '../hooks/useRecipes';

vi.mock('../hooks/useRecipes', () => ({
  useCreateRecipe: vi.fn(),
  useUpdateRecipe: vi.fn(),
}));

describe('RecipeModal Component', () => {
  const mockCreateMutate = vi.fn();
  const mockUpdateMutate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(recipesHooks.useCreateRecipe).mockReturnValue({
      mutate: mockCreateMutate,
      isPending: false,
    } as any);
    vi.mocked(recipesHooks.useUpdateRecipe).mockReturnValue({
      mutate: mockUpdateMutate,
      isPending: false,
    } as any);
  });

  afterEach(() => {
    cleanup();
  });

  it('renders modal in creation mode with empty fields', () => {
    render(<RecipeModal open={true} onClose={vi.fn()} />);

    expect(screen.getByText('Cadastrar Nova Receita')).toBeDefined();
    expect(screen.getByLabelText(/Nome da Receita/i)).toBeDefined();
    expect(screen.getByLabelText(/Rendimento/i)).toBeDefined();
    expect(screen.getByText('Ingredientes')).toBeDefined();
  });

  it('allows adding and removing ingredient rows', () => {
    render(<RecipeModal open={true} onClose={vi.fn()} />);

    const addBtn = screen.getByText(/Adicionar ingrediente/i);
    fireEvent.click(addBtn);

    const ingredientInputs = screen.getAllByPlaceholderText('Nome do ingrediente');
    expect(ingredientInputs.length).toBe(2);

    const removeBtns = screen.getAllByLabelText('Remover ingrediente');
    expect(removeBtns.length).toBe(2);
    fireEvent.click(removeBtns[1]);

    const remainingInputs = screen.getAllByPlaceholderText('Nome do ingrediente');
    expect(remainingInputs.length).toBe(1);
  });

  it('validates required fields before submitting', () => {
    const { container } = render(<RecipeModal open={true} onClose={vi.fn()} />);

    const form = container.querySelector('form')!;
    fireEvent.submit(form);

    expect(screen.getByText('O nome da receita é obrigatório.')).toBeDefined();
    expect(mockCreateMutate).not.toHaveBeenCalled();
  });

  it('calls createRecipe on valid submission', () => {
    render(<RecipeModal open={true} onClose={vi.fn()} />);

    const nameInput = screen.getByLabelText(/Nome da Receita/i);
    fireEvent.change(nameInput, { target: { value: 'Bolo de Banana' } });

    const ingredientInput = screen.getByPlaceholderText('Nome do ingrediente');
    fireEvent.change(ingredientInput, { target: { value: 'Banana Prata' } });

    const submitBtn = screen.getByText('Cadastrar Receita');
    fireEvent.click(submitBtn);

    expect(mockCreateMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Bolo de Banana',
        servings: 1,
        ingredients: [
          expect.objectContaining({
            name: 'Banana Prata',
            amount: 1,
            unit: 'unit',
          }),
        ],
      }),
      expect.any(Object),
    );
  });

  it('prefills fields when editing an existing recipe', () => {
    const existingRecipe = {
      id: 'rec-1',
      userId: 'user-1',
      name: 'Omelete Rápido',
      description: 'Café da manhã reforçado',
      instructions: 'Bata os ovos e frite',
      servings: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ingredients: [
        { id: 'ing-1', recipeId: 'rec-1', name: 'Ovos', amount: 3, unit: 'unit' as const },
      ],
    };

    render(<RecipeModal open={true} onClose={vi.fn()} recipe={existingRecipe} />);

    expect(screen.getByText('Editar Receita')).toBeDefined();
    expect((screen.getByLabelText(/Nome da Receita/i) as HTMLInputElement).value).toBe(
      'Omelete Rápido',
    );
    expect(screen.getByText('Salvar Alterações')).toBeDefined();
  });
});
