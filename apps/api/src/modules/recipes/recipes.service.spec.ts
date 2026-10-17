import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  listRecipes,
  getRecipeById,
  createRecipe,
  updateRecipe,
  deleteRecipe,
} from './recipes.service.js';
import { db } from '../../db/client.js';

vi.mock('../../db/client.js', () => {
  return {
    db: {
      query: {
        recipes: {
          findMany: vi.fn(),
          findFirst: vi.fn(),
        },
      },
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      values: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      returning: vi.fn(),
      transaction: vi.fn(),
    },
  };
});

describe('Recipes Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should list all recipes of a user with ingredients', async () => {
    const mockRecipes = [
      {
        id: 'r1',
        name: 'Panqueca de Banana',
        servings: 2,
        ingredients: [{ id: 'i1', name: 'Banana', amount: 2, unit: 'unit' }],
      },
    ];
    vi.mocked(db.query.recipes.findMany).mockResolvedValueOnce(mockRecipes as any);

    const result = await listRecipes('user-1');
    expect(result).toEqual(mockRecipes);
    expect(db.query.recipes.findMany).toHaveBeenCalled();
  });

  it('should get recipe by id and userId', async () => {
    const mockRecipe = {
      id: 'r1',
      name: 'Panqueca de Banana',
      servings: 2,
      ingredients: [{ id: 'i1', name: 'Banana', amount: 2, unit: 'unit' }],
    };
    vi.mocked(db.query.recipes.findFirst).mockResolvedValueOnce(mockRecipe as any);

    const result = await getRecipeById('r1', 'user-1');
    expect(result).toEqual(mockRecipe);
    expect(db.query.recipes.findFirst).toHaveBeenCalled();
  });

  it('should create a recipe in a transaction', async () => {
    const createdRecipe = {
      id: 'r1',
      userId: 'user-1',
      name: 'Bolo de Cenoura',
      servings: 8,
      createdAt: new Date().toISOString(),
    };
    const createdIngredients = [
      { id: 'i1', recipeId: 'r1', name: 'Cenoura', amount: 3, unit: 'unit' },
    ];

    vi.mocked(db.transaction).mockImplementationOnce((callback: any) => {
      const mockTx = {
        insert: vi.fn().mockReturnValue({
          values: vi.fn().mockReturnValue({
            returning: vi.fn().mockReturnValue({
              all: vi
                .fn()
                .mockReturnValueOnce([createdRecipe])
                .mockReturnValueOnce(createdIngredients),
            }),
          }),
        }),
      };
      return callback(mockTx);
    });

    const result = await createRecipe('user-1', {
      name: 'Bolo de Cenoura',
      servings: 8,
      ingredients: [{ name: 'Cenoura', amount: 3, unit: 'unit' }],
    });

    expect(result).toEqual({
      ...createdRecipe,
      ingredients: createdIngredients,
    });
    expect(db.transaction).toHaveBeenCalled();
  });

  it('should update a recipe and replace ingredients', async () => {
    const existingRecipe = {
      id: 'r1',
      userId: 'user-1',
      name: 'Bolo',
      servings: 8,
      ingredients: [{ id: 'i1', name: 'Cenoura', amount: 3, unit: 'unit' }],
    };
    vi.mocked(db.query.recipes.findFirst).mockResolvedValueOnce(existingRecipe as any);

    const updatedRecipe = { ...existingRecipe, name: 'Bolo de Cenoura Especial' };
    const updatedIngredients = [
      { id: 'i2', recipeId: 'r1', name: 'Cenoura', amount: 4, unit: 'unit' },
    ];

    vi.mocked(db.transaction).mockImplementationOnce((callback: any) => {
      const mockTx = {
        update: vi.fn().mockReturnValue({
          set: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              returning: vi.fn().mockReturnValue({
                all: vi.fn().mockReturnValueOnce([updatedRecipe]),
              }),
            }),
          }),
        }),
        delete: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            run: vi.fn(),
          }),
        }),
        insert: vi.fn().mockReturnValue({
          values: vi.fn().mockReturnValue({
            returning: vi.fn().mockReturnValue({
              all: vi.fn().mockReturnValueOnce(updatedIngredients),
            }),
          }),
        }),
      };
      return callback(mockTx);
    });

    const result = await updateRecipe('r1', 'user-1', {
      name: 'Bolo de Cenoura Especial',
      ingredients: [{ name: 'Cenoura', amount: 4, unit: 'unit' }],
    });

    expect(result).toEqual({
      ...updatedRecipe,
      ingredients: updatedIngredients,
    });
    expect(db.transaction).toHaveBeenCalled();
  });

  it('should delete a recipe', async () => {
    vi.mocked((db as any).returning).mockResolvedValueOnce([{ id: 'r1' }]);

    const result = await deleteRecipe('r1', 'user-1');
    expect(result).toEqual({ id: 'r1' });
    expect(db.delete).toHaveBeenCalled();
  });
});
