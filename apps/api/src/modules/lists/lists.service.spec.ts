import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  listLists,
  getListById,
  createList,
  updateList,
  deleteList,
  createListItem,
  updateListItem,
  deleteListItem,
} from './lists.service.js';
import { db } from '../../db/client.js';

vi.mock('../../db/client.js', () => {
  return {
    db: {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn(),
      insert: vi.fn().mockReturnThis(),
      values: vi.fn().mockResolvedValue([]),
      update: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      returning: vi.fn(),
    },
  };
});

describe('Lists Service', () => {
  const mockUserId = 'user-001';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should list lists and associate items', async () => {
    const mockLists = [
      {
        id: 'list-1',
        userId: mockUserId,
        title: 'Compras',
        visibility: 'personal',
        notes: '',
        isFeatured: false,
        createdAt: '2026-10-03T00:00:00.000Z',
        updatedAt: '2026-10-03T00:00:00.000Z',
      },
    ];
    const mockItems = [
      {
        id: 'item-1',
        listId: 'list-1',
        userId: mockUserId,
        body: 'Leite',
        checked: 0,
        sortOrder: 1,
        createdAt: '2026-10-03T00:00:00.000Z',
        updatedAt: '2026-10-03T00:00:00.000Z',
      },
    ];

    vi.mocked(db.orderBy)
      .mockResolvedValueOnce(mockLists as any)
      .mockResolvedValueOnce(mockItems as any);

    const result = await listLists(mockUserId);
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Compras');
    expect(result[0].items).toHaveLength(1);
    expect(result[0].items![0].body).toBe('Leite');
  });

  it('should create a new list', async () => {
    const input = { title: 'Tarefas', visibility: 'personal' as const, notes: 'Notas', isFeatured: false };
    const result = await createList(mockUserId, input);

    expect(result.title).toBe('Tarefas');
    expect(result.userId).toBe(mockUserId);
    expect(db.insert).toHaveBeenCalled();
  });

  it('should delete a list', async () => {
    vi.mocked(db.returning).mockResolvedValueOnce([{ id: 'list-1' }] as any);

    const result = await deleteList(mockUserId, 'list-1');
    expect(result).toBe(true);
    expect(db.delete).toHaveBeenCalled();
  });
});
