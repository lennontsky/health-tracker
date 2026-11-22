import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../../db/client.js';
import {
  createSymptom,
  createSymptomLog,
  deleteSymptom,
  deleteSymptomLog,
  findMedicationLogById,
  findSymptomByName,
  findSymptomLogById,
  listSymptomLogs,
  listSymptoms,
  updateSymptom,
  updateSymptomLog,
} from './symptoms.service.js';

vi.mock('../../db/client.js', () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('Symptoms Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createSymptom', () => {
    it('deve persistir subjectId quando fornecido', async () => {
      const mockReturning = vi.fn().mockResolvedValue([
        {
          id: 'sym-1',
          userId: 'user-1',
          name: 'Espasmo',
          subjectId: 'dep-1',
          createdAt: '2026-10-11T00:00:00.000Z',
        },
      ]);
      const mockValues = vi.fn().mockReturnValue({ returning: mockReturning });
      vi.mocked(db.insert).mockReturnValue({ values: mockValues } as any);

      const result = await createSymptom('user-1', 'Espasmo', 'dep-1');

      expect(db.insert).toHaveBeenCalled();
      expect(mockValues).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-1',
          name: 'Espasmo',
          subjectId: 'dep-1',
        }),
      );
      expect(result.subjectId).toBe('dep-1');
    });

    it('deve persistir subjectId como null quando omitido', async () => {
      const mockReturning = vi.fn().mockResolvedValue([
        {
          id: 'sym-2',
          userId: 'user-1',
          name: 'Enxaqueca',
          subjectId: null,
          createdAt: '2026-10-11T00:00:00.000Z',
        },
      ]);
      const mockValues = vi.fn().mockReturnValue({ returning: mockReturning });
      vi.mocked(db.insert).mockReturnValue({ values: mockValues } as any);

      const result = await createSymptom('user-1', 'Enxaqueca');

      expect(mockValues).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-1',
          name: 'Enxaqueca',
          subjectId: null,
        }),
      );
      expect(result.subjectId).toBeNull();
    });
  });

  describe('findSymptomByName', () => {
    it('deve buscar sintoma específico do subjectId quando fornecido', async () => {
      const mockLimit = vi.fn().mockResolvedValue([{ id: 'sym-1', subjectId: 'dep-1' }]);
      const mockWhere = vi.fn().mockReturnValue({ limit: mockLimit });
      const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
      vi.mocked(db.select).mockReturnValue({ from: mockFrom } as any);

      const result = await findSymptomByName('user-1', 'Espasmo', 'dep-1');

      expect(result).toEqual({ id: 'sym-1', subjectId: 'dep-1' });
    });

    it('deve buscar sintoma padrão (subjectId null ou userId) quando não houver subjectId', async () => {
      const mockLimit = vi.fn().mockResolvedValue([{ id: 'sym-2', subjectId: null }]);
      const mockWhere = vi.fn().mockReturnValue({ limit: mockLimit });
      const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
      vi.mocked(db.select).mockReturnValue({ from: mockFrom } as any);

      const result = await findSymptomByName('user-1', 'Enxaqueca');

      expect(result).toEqual({ id: 'sym-2', subjectId: null });
    });

    it('não deve retornar sintoma padrão quando exactSubject=true para um dependente sem sintoma próprio', async () => {
      const mockLimit = vi.fn().mockResolvedValue([]);
      const mockWhere = vi.fn().mockReturnValue({ limit: mockLimit });
      const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
      vi.mocked(db.select).mockReturnValue({ from: mockFrom } as any);

      const result = await findSymptomByName('user-1', 'Espasmo', 'dep-1', true);

      expect(result).toBeUndefined();
      expect(db.select).toHaveBeenCalledTimes(1);
    });
  });

  describe('listSymptoms', () => {
    it('deve filtrar por subjectId quando fornecido para dependente', async () => {
      const mockOrderBy = vi.fn().mockResolvedValue([
        { id: 'sym-1', name: 'Espasmo', subjectId: 'dep-1' },
      ]);
      const mockWhere = vi.fn().mockReturnValue({ orderBy: mockOrderBy });
      const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
      vi.mocked(db.select).mockReturnValue({ from: mockFrom } as any);

      const result = await listSymptoms('user-1', 'dep-1');

      expect(result).toHaveLength(1);
      expect(result[0].subjectId).toBe('dep-1');
    });

    it('deve isolar o perfil padrão (subjectId null ou igual a userId) quando subjectId não for fornecido', async () => {
      const mockOrderBy = vi.fn().mockResolvedValue([
        { id: 'sym-2', name: 'Enxaqueca', subjectId: null },
      ]);
      const mockWhere = vi.fn().mockReturnValue({ orderBy: mockOrderBy });
      const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
      vi.mocked(db.select).mockReturnValue({ from: mockFrom } as any);

      const result = await listSymptoms('user-1');

      expect(mockWhere).toHaveBeenCalled();
      expect(result).toHaveLength(1);
      expect(result[0].subjectId).toBeNull();
    });
  });

  describe('createSymptomLog', () => {
    it('deve persistir subjectId no log de sintoma', async () => {
      const mockReturning = vi.fn().mockResolvedValue([
        {
          id: 'log-1',
          userId: 'user-1',
          symptomId: 'sym-1',
          subjectId: 'dep-1',
          intensity: 4,
          loggedAt: '2026-10-11T00:00:00.000Z',
          medicationLogId: null,
          notes: 'Forte incômodo',
        },
      ]);
      const mockValues = vi.fn().mockReturnValue({ returning: mockReturning });
      vi.mocked(db.insert).mockReturnValue({ values: mockValues } as any);

      const result = await createSymptomLog('user-1', 'sym-1', {
        intensity: 4,
        subjectId: 'dep-1',
        notes: 'Forte incômodo',
      });

      expect(mockValues).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-1',
          symptomId: 'sym-1',
          subjectId: 'dep-1',
          intensity: 4,
        }),
      );
      expect(result.subjectId).toBe('dep-1');
    });
  });

  describe('listSymptomLogs', () => {
    it('deve incluir subjectId na projeção e filtrar por subjectId', async () => {
      const mockOrderBy = vi.fn().mockResolvedValue([
        {
          id: 'log-1',
          userId: 'user-1',
          subjectId: 'dep-1',
          symptomId: 'sym-1',
          symptomName: 'Espasmo',
          intensity: 3,
        },
      ]);
      const mockWhere = vi.fn().mockReturnValue({ orderBy: mockOrderBy });
      const mockInnerJoin = vi.fn().mockReturnValue({ where: mockWhere });
      const mockFrom = vi.fn().mockReturnValue({ innerJoin: mockInnerJoin });
      vi.mocked(db.select).mockReturnValue({ from: mockFrom } as any);

      const result = await listSymptomLogs('user-1', 'dep-1');

      expect(result).toHaveLength(1);
      expect(result[0].subjectId).toBe('dep-1');
    });

    it('deve isolar ocorrências do perfil padrão quando subjectId for omitido', async () => {
      const mockOrderBy = vi.fn().mockResolvedValue([
        {
          id: 'log-2',
          userId: 'user-1',
          subjectId: null,
          symptomId: 'sym-2',
          symptomName: 'Enxaqueca',
          intensity: 2,
        },
      ]);
      const mockWhere = vi.fn().mockReturnValue({ orderBy: mockOrderBy });
      const mockInnerJoin = vi.fn().mockReturnValue({ where: mockWhere });
      const mockFrom = vi.fn().mockReturnValue({ innerJoin: mockInnerJoin });
      vi.mocked(db.select).mockReturnValue({ from: mockFrom } as any);

      const result = await listSymptomLogs('user-1');

      expect(mockWhere).toHaveBeenCalled();
      expect(result).toHaveLength(1);
      expect(result[0].subjectId).toBeNull();
    });
  });

  describe('findSymptomLogById', () => {
    it('deve retornar o log existente com seu subjectId quando encontrado', async () => {
      const mockLimit = vi.fn().mockResolvedValue([
        {
          id: 'log-1',
          subjectId: 'dep-1',
          symptomId: 'sym-1',
        },
      ]);
      const mockWhere = vi.fn().mockReturnValue({ limit: mockLimit });
      const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
      vi.mocked(db.select).mockReturnValue({ from: mockFrom } as any);

      const result = await findSymptomLogById('user-1', 'log-1');

      expect(db.select).toHaveBeenCalled();
      expect(result).toEqual({
        id: 'log-1',
        subjectId: 'dep-1',
        symptomId: 'sym-1',
      });
    });

    it('deve retornar undefined quando o log não existir ou não pertencer ao usuário', async () => {
      const mockLimit = vi.fn().mockResolvedValue([]);
      const mockWhere = vi.fn().mockReturnValue({ limit: mockLimit });
      const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
      vi.mocked(db.select).mockReturnValue({ from: mockFrom } as any);

      const result = await findSymptomLogById('user-1', 'log-inexistente');

      expect(result).toBeUndefined();
    });
  });
});
