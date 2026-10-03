import { describe, it, expect, vi, beforeEach } from 'vitest';
import { listTags, createTag, deleteTag, getTagById } from './tags.service.js';
import { db } from '../../db/client.js';

vi.mock('../../db/client.js', () => {
  return {
    db: {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockResolvedValue([{ id: 'tag-1', name: 'Saúde', color: '#10b981', isSystem: true }]),
      limit: vi.fn().mockResolvedValue([{ id: 'tag-1', name: 'Saúde', color: '#10b981', isSystem: true }]),
      insert: vi.fn().mockReturnThis(),
      values: vi.fn().mockReturnThis(),
      returning: vi.fn().mockResolvedValue([{ id: 'tag-2', name: 'Foco', color: '#ff00aa', isSystem: false }]),
      delete: vi.fn().mockReturnThis(),
    },
  };
});

describe('Tags Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve listar tags cadastradas do usuário', async () => {
    const result = await listTags('user-1');
    expect(result).toEqual([{ id: 'tag-1', name: 'Saúde', color: '#10b981', isSystem: true }]);
    expect(db.select).toHaveBeenCalled();
  });

  it('deve criar uma nova tag', async () => {
    const result = await createTag('user-1', {
      name: 'Foco',
      color: '#ff00aa',
    });

    expect(result).toEqual({ id: 'tag-2', name: 'Foco', color: '#ff00aa', isSystem: false });
    expect(db.insert).toHaveBeenCalled();
  });

  it('deve impedir a exclusão de tags do sistema', async () => {
    vi.mocked(db.select).mockReturnThis();
    vi.mocked(db.from).mockReturnThis();
    vi.mocked((db as any).where).mockReturnThis();
    vi.mocked((db as any).limit).mockResolvedValueOnce([{ id: 'tag-system', isSystem: true }]);

    await expect(deleteTag('user-1', 'tag-system')).rejects.toThrow('Tags de sistema não podem ser excluídas');
  });

  it('deve permitir a exclusão de tags personalizadas', async () => {
    vi.mocked(db.select).mockReturnThis();
    vi.mocked(db.from).mockReturnThis();
    vi.mocked((db as any).where).mockReturnThis();
    vi.mocked((db as any).limit).mockResolvedValueOnce([{ id: 'tag-custom', isSystem: false }]);
    vi.mocked(db.delete).mockReturnThis();
    vi.mocked((db as any).returning).mockResolvedValueOnce([{ id: 'tag-custom' }]);

    const result = await deleteTag('user-1', 'tag-custom');
    expect(result).toEqual({ id: 'tag-custom' });
    expect(db.delete).toHaveBeenCalled();
  });
});
