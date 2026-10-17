import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  listMeals,
  getMeal,
  createMeal,
  updateMeal,
  deleteMeal,
} from './meals.service.js';
import { db } from '../../db/client.js';

vi.mock('../../db/client.js', () => {
  return {
    db: {
      query: {
        meals: {
          findMany: vi.fn(),
          findFirst: vi.fn(),
        },
      },
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn(),
      limit: vi.fn(),
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      values: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
      returning: vi.fn(),
      transaction: vi.fn(),
    },
  };
});

vi.mock('../../lib/uploads.js', () => ({
  getUploadsDir: vi.fn().mockReturnValue('/uploads/meals'),
  ensureUploadsDir: vi.fn().mockResolvedValue('/uploads/meals'),
}));

describe('Meals Service with Items & Tags integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should list meals with consumed items and filter by tag', async () => {
    const mockMeals = [
      {
        id: 'm1',
        userId: 'user-1',
        category: 'lunch',
        description: 'Almoço saudável',
        tags: ['Alta proteína'],
        eatenAt: new Date().toISOString(),
        items: [
          {
            id: 'item-1',
            mealId: 'm1',
            recipeId: 'rec-1',
            name: 'Panqueca de Aveia',
            amount: 1.5,
            unit: 'portion',
          },
        ],
      },
      {
        id: 'm2',
        userId: 'user-1',
        category: 'lunch',
        description: 'Salada',
        tags: ['Leve', 'Vegetariano'],
        eatenAt: new Date().toISOString(),
        items: [],
      },
    ];

    vi.mocked(db.query.meals.findMany).mockResolvedValueOnce(mockMeals as any);

    const result = await listMeals('user-1', undefined, 'alta proteína');
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('m1');
    expect(db.query.meals.findMany).toHaveBeenCalled();
  });

  it('should get meal by id and userId with items', async () => {
    const mockMeal = {
      id: 'm1',
      userId: 'user-1',
      category: 'lunch',
      description: 'Almoço',
      eatenAt: new Date().toISOString(),
      items: [
        {
          id: 'item-1',
          mealId: 'm1',
          name: 'Maçã',
          amount: 1,
          unit: 'unit',
        },
      ],
    };

    vi.mocked(db.query.meals.findFirst).mockResolvedValueOnce(mockMeal as any);

    const result = await getMeal('m1', 'user-1');
    expect(result).toEqual(mockMeal);
    expect(db.query.meals.findFirst).toHaveBeenCalled();
  });

  it('should create meal with items and tags in a transaction', async () => {
    const createdMeal = {
      id: 'm1',
      userId: 'user-1',
      category: 'breakfast',
      description: 'Café da manhã',
      tags: ['Alta proteína'],
      photoPath: null,
      eatenAt: new Date().toISOString(),
    };

    const createdItems = [
      {
        id: 'item-1',
        mealId: 'm1',
        recipeId: 'rec-1',
        name: 'Omelete',
        amount: 1,
        unit: 'portion',
      },
    ];

    vi.mocked(db.transaction).mockImplementationOnce((callback: any) => {
      const mockTx = {
        insert: vi.fn().mockReturnValue({
          values: vi.fn().mockReturnValue({
            returning: vi.fn().mockReturnValue({
              all: vi
                .fn()
                .mockReturnValueOnce([createdMeal])
                .mockReturnValueOnce(createdItems),
            }),
          }),
        }),
      };
      return callback(mockTx);
    });

    const result = await createMeal(
      'user-1',
      {
        category: 'breakfast',
        description: 'Café da manhã',
        tags: ['Alta proteína'],
        items: [
          {
            recipeId: 'rec-1',
            name: 'Omelete',
            amount: 1,
            unit: 'portion',
          },
        ],
      },
      null,
    );

    expect(result).toEqual({
      ...createdMeal,
      items: createdItems,
    });
    expect(db.transaction).toHaveBeenCalled();
  });

  it('should update meal and update items and tags', async () => {
    const existingMeal = {
      id: 'm1',
      userId: 'user-1',
      category: 'lunch',
      description: 'Lanche anterior',
      tags: [],
      items: [],
      photoPath: null,
      eatenAt: new Date().toISOString(),
    };
    vi.mocked(db.query.meals.findFirst).mockResolvedValueOnce(existingMeal as any);

    const updatedMeal = {
      id: 'm1',
      userId: 'user-1',
      category: 'snack',
      description: 'Lanche',
      tags: ['Baixo carboidrato'],
      photoPath: null,
      eatenAt: new Date().toISOString(),
    };

    const updatedItems = [
      {
        id: 'item-3',
        mealId: 'm1',
        name: 'Iogurte com aveia',
        amount: 150,
        unit: 'g',
      },
    ];

    vi.mocked(db.transaction).mockImplementationOnce((callback: any) => {
      const mockTx = {
        update: vi.fn().mockReturnValue({
          set: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              returning: vi.fn().mockReturnValue({
                all: vi.fn().mockReturnValueOnce([updatedMeal]),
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
              all: vi.fn().mockReturnValueOnce(updatedItems),
            }),
          }),
        }),
      };
      return callback(mockTx);
    });

    const result = await updateMeal('m1', 'user-1', {
      category: 'snack',
      tags: ['Baixo carboidrato'],
      items: [
        {
          name: 'Iogurte com aveia',
          amount: 150,
          unit: 'g',
        },
      ],
    });

    expect(result).toEqual({
      ...updatedMeal,
      items: updatedItems,
    });
    expect(db.transaction).toHaveBeenCalled();
  });

  it('should delete meal and return deleted item', async () => {
    vi.mocked((db as any).returning).mockResolvedValueOnce([
      { id: 'm1', photoPath: null },
    ]);

    const result = await deleteMeal('m1', 'user-1');
    expect(result).toEqual({ id: 'm1', photoPath: null });
    expect(db.delete).toHaveBeenCalled();
  });
});
