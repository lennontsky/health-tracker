import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  listSubstanceLogs,
  createSubstanceLog,
  updateSubstanceLog,
  deleteSubstanceLog,
} from './substances.service.js';
import { db } from '../../db/client.js';

vi.mock('../../db/client.js', () => {
  return {
    db: {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn(),
      insert: vi.fn().mockReturnThis(),
      values: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      returning: vi.fn(),
    },
  };
});

describe('Substances Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('listSubstanceLogs', () => {
    it('deve listar registros de substâncias ordenados por loggedAt desc', async () => {
      const mockLogs = [
        {
          id: 'sub-1',
          userId: 'user-1',
          name: 'Café',
          amount: 200,
          unit: 'ml',
          loggedAt: '2026-10-22T08:00:00.000Z',
        },
      ];
      vi.mocked(db.select).mockReturnThis();
      vi.mocked(db.from).mockReturnThis();
      vi.mocked((db as any).where).mockReturnThis();
      vi.mocked((db as any).orderBy).mockResolvedValueOnce(mockLogs);

      const result = await listSubstanceLogs('user-1');
      expect(result).toEqual(mockLogs);
      expect(db.select).toHaveBeenCalled();
    });

    it('deve filtrar por subjectId quando fornecido', async () => {
      vi.mocked(db.select).mockReturnThis();
      vi.mocked(db.from).mockReturnThis();
      vi.mocked((db as any).where).mockReturnThis();
      vi.mocked((db as any).orderBy).mockResolvedValueOnce([]);

      const result = await listSubstanceLogs('user-1', 'subject-123');
      expect(result).toEqual([]);
      expect(db.select).toHaveBeenCalled();
    });
  });

  describe('createSubstanceLog', () => {
    it('deve criar um novo registro e retornar o log criado', async () => {
      const createdItem = {
        id: 'sub-new',
        userId: 'user-1',
        name: 'Chá Verde',
        amount: 250,
        unit: 'ml',
        effects: ['foco'],
        loggedAt: '2026-10-22T10:00:00.000Z',
        createdAt: '2026-10-22T10:00:00.000Z',
      };

      vi.mocked(db.insert).mockReturnThis();
      vi.mocked((db as any).values).mockResolvedValueOnce({});
      vi.mocked(db.select).mockReturnThis();
      vi.mocked(db.from).mockReturnThis();
      vi.mocked((db as any).where).mockResolvedValueOnce([createdItem]);

      const result = await createSubstanceLog('user-1', {
        name: 'Chá Verde',
        amount: 250,
        unit: 'ml',
        effects: ['foco'],
      });

      expect(result).toEqual(createdItem);
      expect(db.insert).toHaveBeenCalled();
    });
  });

  describe('updateSubstanceLog', () => {
    it('deve atualizar o registro usando returning() e retornar o objeto atualizado', async () => {
      const updatedItem = {
        id: 'sub-1',
        userId: 'user-1',
        name: 'Café Expresso',
        amount: 60,
        unit: 'ml',
      };

      vi.mocked(db.update).mockReturnThis();
      vi.mocked((db as any).set).mockReturnThis();
      vi.mocked((db as any).where).mockReturnThis();
      vi.mocked((db as any).returning).mockResolvedValueOnce([updatedItem]);

      const result = await updateSubstanceLog('user-1', 'sub-1', { amount: 60 });
      expect(result).toEqual(updatedItem);
      expect(db.update).toHaveBeenCalled();
      expect((db as any).returning).toHaveBeenCalled();
    });

    it('deve retornar null se o registro não for encontrado para o usuário', async () => {
      vi.mocked(db.update).mockReturnThis();
      vi.mocked((db as any).set).mockReturnThis();
      vi.mocked((db as any).where).mockReturnThis();
      vi.mocked((db as any).returning).mockResolvedValueOnce([]);

      const result = await updateSubstanceLog('user-1', 'sub-inexistente', { amount: 50 });
      expect(result).toBeNull();
    });
  });

  describe('deleteSubstanceLog', () => {
    it('deve deletar o registro usando returning() e retornar true se excluído', async () => {
      vi.mocked(db.delete).mockReturnThis();
      vi.mocked((db as any).where).mockReturnThis();
      vi.mocked((db as any).returning).mockResolvedValueOnce([{ id: 'sub-1' }]);

      const result = await deleteSubstanceLog('user-1', 'sub-1');
      expect(result).toBe(true);
      expect(db.delete).toHaveBeenCalled();
      expect((db as any).returning).toHaveBeenCalled();
    });

    it('deve retornar false se nenhum registro foi excluído', async () => {
      vi.mocked(db.delete).mockReturnThis();
      vi.mocked((db as any).where).mockReturnThis();
      vi.mocked((db as any).returning).mockResolvedValueOnce([]);

      const result = await deleteSubstanceLog('user-1', 'sub-inexistente');
      expect(result).toBe(false);
    });
  });
});
