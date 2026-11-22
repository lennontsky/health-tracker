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
  const createChainable = () => {
    let resolvedData: any = [];
    const chain: any = {
      select: vi.fn(() => chain),
      from: vi.fn(() => chain),
      where: vi.fn(() => chain),
      orderBy: vi.fn(() => Promise.resolve(resolvedData)),
      insert: vi.fn(() => chain),
      values: vi.fn(() => Promise.resolve([])),
      update: vi.fn(() => chain),
      set: vi.fn(() => chain),
      delete: vi.fn(() => chain),
      returning: vi.fn(() => Promise.resolve([])),
      then(resolve: any, reject: any) {
        return Promise.resolve(resolvedData).then(resolve, reject);
      },
      __setResolvedData(data: any) {
        resolvedData = data;
      },
    };
    return chain;
  };

  const chainInstance = createChainable();
  return { db: chainInstance };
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

  it('should create a new list with subjectId', async () => {
    const input = {
      title: 'Tarefas',
      subjectId: 'subject-002',
      visibility: 'personal' as const,
      notes: 'Notas',
      isFeatured: false,
    };
    const result = await createList(mockUserId, input);

    expect(result.title).toBe('Tarefas');
    expect(result.userId).toBe(mockUserId);
    expect(result.subjectId).toBe('subject-002');
    expect(db.insert).toHaveBeenCalled();
  });

  it('should return null in getListById if personal list belongs to another subject', async () => {
    const mockList = {
      id: 'list-private',
      userId: mockUserId,
      subjectId: 'subject-other',
      title: 'Lista Secreta',
      visibility: 'personal',
      notes: '',
      isFeatured: false,
      createdAt: '2026-10-03T00:00:00.000Z',
      updatedAt: '2026-10-03T00:00:00.000Z',
    };

    (db as any).__setResolvedData([mockList]);

    const result = await getListById(mockUserId, 'list-private', 'subject-me');
    expect(result).toBeNull();
  });

  it('should return list in getListById if list is public even for another subject', async () => {
    const mockList = {
      id: 'list-public',
      userId: mockUserId,
      subjectId: 'subject-other',
      title: 'Mercado',
      visibility: 'public',
      notes: '',
      isFeatured: false,
      createdAt: '2026-10-03T00:00:00.000Z',
      updatedAt: '2026-10-03T00:00:00.000Z',
    };

    (db as any).__setResolvedData([mockList]);
    vi.mocked(db.orderBy).mockResolvedValueOnce([] as any);

    const result = await getListById(mockUserId, 'list-public', 'subject-me');
    expect(result).not.toBeNull();
    expect(result?.title).toBe('Mercado');
  });

  it('should create a new list with category', async () => {
    const input = {
      title: 'Mala de Férias',
      category: 'Viagem',
      visibility: 'personal' as const,
      notes: 'Roupas de banho',
      isFeatured: false,
    };
    const result = await createList(mockUserId, input);

    expect(result.title).toBe('Mala de Férias');
    expect(result.category).toBe('Viagem');
    expect(result.userId).toBe(mockUserId);
    expect(db.insert).toHaveBeenCalled();
  });

  it('should create a new list with eventId', async () => {
    const input = {
      title: 'Mala da Viagem',
      eventId: 'event-uuid-123',
      visibility: 'personal' as const,
      notes: 'Checklist para praia',
      isFeatured: false,
    };
    const result = await createList(mockUserId, input);

    expect(result.title).toBe('Mala da Viagem');
    expect(result.userId).toBe(mockUserId);
    expect(result.eventId).toBe('event-uuid-123');
    expect(db.insert).toHaveBeenCalled();
  });

  it('should list lists and attach event details when eventId is present', async () => {
    const mockLists = [
      {
        id: 'list-1',
        userId: mockUserId,
        eventId: 'event-uuid-123',
        title: 'Checklist da Viagem',
        visibility: 'personal',
        notes: '',
        isFeatured: false,
        createdAt: '2026-10-03T00:00:00.000Z',
        updatedAt: '2026-10-03T00:00:00.000Z',
      },
    ];
    const mockEvents = [
      {
        id: 'event-uuid-123',
        title: 'Viagem para Floripa',
        startTime: '2026-11-01T10:00:00.000Z',
        endTime: '2026-11-05T18:00:00.000Z',
        isAllDay: 0,
      },
    ];

    vi.mocked(db.orderBy)
      .mockResolvedValueOnce(mockLists as any) // userLists
      .mockResolvedValueOnce([] as any); // items

    (db as any).__setResolvedData(mockEvents);

    const result = await listLists(mockUserId, undefined, { eventId: 'event-uuid-123' });
    expect(result).toHaveLength(1);
    expect(result[0].eventId).toBe('event-uuid-123');
    expect(result[0].event).toBeDefined();
    expect(result[0].event?.title).toBe('Viagem para Floripa');
  });

  it('should delete a list', async () => {
    const mockList = {
      id: 'list-1',
      userId: mockUserId,
      subjectId: mockUserId,
      title: 'Lista 1',
      visibility: 'personal',
      notes: '',
      isFeatured: false,
      createdAt: '2026-10-03T00:00:00.000Z',
      updatedAt: '2026-10-03T00:00:00.000Z',
    };

    (db as any).__setResolvedData([mockList]);
    vi.mocked(db.orderBy).mockResolvedValueOnce([] as any);
    vi.mocked(db.returning).mockResolvedValueOnce([{ id: 'list-1' }] as any);

    const result = await deleteList(mockUserId, 'list-1', mockUserId);
    expect(result).toBe(true);
    expect(db.delete).toHaveBeenCalled();
  });
  it('should list archived lists when archived option is true', async () => {
    const mockArchivedLists = [
      {
        id: 'list-archived-1',
        userId: mockUserId,
        title: 'Mala Antiga',
        visibility: 'personal',
        notes: '',
        isFeatured: false,
        isArchived: true,
        createdAt: '2026-10-03T00:00:00.000Z',
        updatedAt: '2026-10-03T00:00:00.000Z',
      },
    ];

    vi.mocked(db.orderBy)
      .mockResolvedValueOnce(mockArchivedLists as any)
      .mockResolvedValueOnce([] as any);

    const result = await listLists(mockUserId, undefined, { archived: true });
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Mala Antiga');
    expect(result[0].isArchived).toBe(true);
  });

  it('should reset isFeatured to false when updating list to isArchived: true', async () => {
    const mockList = {
      id: 'list-featured',
      userId: mockUserId,
      subjectId: mockUserId,
      title: 'Lista Destaque',
      visibility: 'personal',
      notes: '',
      isFeatured: true,
      isArchived: false,
      createdAt: '2026-10-03T00:00:00.000Z',
      updatedAt: '2026-10-03T00:00:00.000Z',
    };

    (db as any).__setResolvedData([mockList]);
    vi.mocked(db.orderBy).mockResolvedValue([] as any);

    await updateList(mockUserId, 'list-featured', { isArchived: true });

    expect(db.update).toHaveBeenCalled();
    expect(db.set).toHaveBeenCalledWith(
      expect.objectContaining({
        isArchived: true,
        isFeatured: false,
      })
    );
  });

  it('should allow creating a featured list without unfeaturing other existing lists', async () => {
    const input = {
      title: 'Segunda Lista Fixada',
      visibility: 'personal' as const,
      notes: '',
      isFeatured: true,
    };

    const result = await createList(mockUserId, input);

    expect(result.isFeatured).toBe(true);
    expect(db.insert).toHaveBeenCalled();
    // Should not call db.update to unfeature other lists
    expect(db.update).not.toHaveBeenCalled();
  });

  it('should allow updating a list to isFeatured: true without unfeaturing other lists', async () => {
    const mockList = {
      id: 'list-2',
      userId: mockUserId,
      subjectId: mockUserId,
      title: 'Lista 2',
      visibility: 'personal',
      notes: '',
      isFeatured: false,
      isArchived: false,
      createdAt: '2026-10-03T00:00:00.000Z',
      updatedAt: '2026-10-03T00:00:00.000Z',
    };

    (db as any).__setResolvedData([mockList]);
    vi.mocked(db.orderBy).mockResolvedValue([] as any);

    await updateList(mockUserId, 'list-2', { isFeatured: true });

    // db.update should only be called once (for the target list itself, not a bulk unfeature)
    expect(db.update).toHaveBeenCalledTimes(1);
    expect(db.set).toHaveBeenCalledWith(
      expect.objectContaining({
        isFeatured: true,
      }),
    );
  });
});
