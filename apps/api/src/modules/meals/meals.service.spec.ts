import { describe, it, expect, vi, beforeEach } from 'vitest';
import { listMeals, createMeal, updateMeal, deleteMeal } from './meals.service.js';
import { db } from '../../db/client.js';

vi.mock('../../db/client.js', () => {
  return {
    db: {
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
    },
  };
});

describe('Meals Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should list all meals for user', async () => {
    const mockMeals = [
      { id: '1', description: 'Ovos mexidos', tags: ['Alta proteína'] },
      { id: '2', description: 'Salada', tags: ['Leve', 'Vegetariano'] },
    ];
    vi.mocked((db as any).orderBy).mockResolvedValueOnce(mockMeals);

    const result = await listMeals('user-1');
    expect(result).toEqual(mockMeals);
    expect(db.select).toHaveBeenCalled();
  });

  it('should filter meals by tag case-insensitively', async () => {
    const mockMeals = [
      { id: '1', description: 'Ovos mexidos', tags: ['Alta proteína'] },
      { id: '2', description: 'Salada', tags: ['Leve', 'Vegetariano'] },
    ];
    vi.mocked((db as any).orderBy).mockResolvedValueOnce(mockMeals);

    const result = await listMeals('user-1', undefined, 'alta proteína');
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('1');
  });

  it('should create a meal with tags', async () => {
    const newMeal = {
      id: 'meal-1',
      userId: 'user-1',
      category: 'lunch',
      description: 'Frango com batata doce',
      tags: ['Alta proteína', 'Fitness'],
      photoPath: null,
      eatenAt: new Date().toISOString(),
    };
    vi.mocked((db as any).returning).mockResolvedValueOnce([newMeal]);

    const result = await createMeal(
      'user-1',
      { category: 'lunch', description: 'Frango com batata doce', tags: ['Alta proteína', 'Fitness'] },
      null,
    );

    expect(result).toEqual(newMeal);
    expect(db.insert).toHaveBeenCalled();
  });

  it('should update a meal with new tags', async () => {
    const updatedMeal = {
      id: 'meal-1',
      userId: 'user-1',
      category: 'lunch',
      description: 'Frango com salada',
      tags: ['Baixo carboidrato'],
      photoPath: null,
      eatenAt: new Date().toISOString(),
    };
    vi.mocked((db as any).returning).mockResolvedValueOnce([updatedMeal]);

    const result = await updateMeal('meal-1', 'user-1', {
      description: 'Frango com salada',
      tags: ['Baixo carboidrato'],
    });

    expect(result).toEqual(updatedMeal);
    expect(db.update).toHaveBeenCalled();
  });

  it('should delete a meal', async () => {
    vi.mocked((db as any).returning).mockResolvedValueOnce([{ id: 'meal-1', photoPath: null }]);

    const result = await deleteMeal('meal-1', 'user-1');
    expect(result).toEqual({ id: 'meal-1', photoPath: null });
    expect(db.delete).toHaveBeenCalled();
  });
});
