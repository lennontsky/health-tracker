import { describe, it, expect, vi, beforeEach } from 'vitest';
import { 
  listMedications, 
  createMedication, 
  updateMedication, 
  deleteMedication,
  listMedicationLogs,
  createMedicationLog,
  updateMedicationLog,
  deleteMedicationLog
} from './medications.service.js';
import { db } from '../../db/client.js';

vi.mock('../../db/client.js', () => {
  return {
    db: {
      select: vi.fn().mockReturnThis(),
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([{ id: '1' }]),
      
      insert: vi.fn().mockReturnThis(),
      update: vi.fn().mockReturnThis(),
      delete: vi.fn().mockReturnThis(),
      values: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
      returning: vi.fn(),
    }
  };
});

describe('Medications Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Medications', () => {
    it('should list medications with default user fallback', async () => {
      vi.mocked((db as any).orderBy).mockResolvedValueOnce([{ id: '1', name: 'Aspirin' }]);
      const result = await listMedications('user-1');
      expect(result).toEqual([{ id: '1', name: 'Aspirin' }]);
      expect(db.where).toHaveBeenCalled();
    });

    it('should list medications for specific subjectId', async () => {
      vi.mocked((db as any).orderBy).mockResolvedValueOnce([{ id: '2', name: 'Pet Med' }]);
      const result = await listMedications('user-1', 'subject-pet');
      expect(result).toEqual([{ id: '2', name: 'Pet Med' }]);
    });

    it('should list medications without subject filter when subjectId is all', async () => {
      vi.mocked((db as any).orderBy).mockResolvedValueOnce([{ id: '1' }, { id: '2' }]);
      const result = await listMedications('user-1', 'all');
      expect(result).toEqual([{ id: '1' }, { id: '2' }]);
    });

    it('should create medication with default subjectId when omitted', async () => {
      vi.mocked((db as any).returning).mockResolvedValueOnce([{ id: '2', name: 'Tylenol', subjectId: 'user-1' }]);
      const result = await createMedication('user-1', { name: 'Tylenol' });
      expect(result).toEqual({ id: '2', name: 'Tylenol', subjectId: 'user-1' });
      expect(db.values).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-1',
          subjectId: 'user-1',
          name: 'Tylenol',
        }),
      );
    });

    it('should update medication', async () => {
      vi.mocked((db as any).returning).mockResolvedValueOnce([{ id: '1', name: 'Aspirin 500mg' }]);
      const result = await updateMedication('user-1', '1', { name: 'Aspirin 500mg' });
      expect(result).toEqual({ id: '1', name: 'Aspirin 500mg' });
    });

    it('should delete medication', async () => {
      vi.mocked((db as any).returning).mockResolvedValueOnce([{ id: '1' }]);
      const result = await deleteMedication('user-1', '1');
      expect(result).toEqual({ id: '1' });
    });
  });

  describe('Medication Logs', () => {
    it('should list medication logs with default user fallback', async () => {
      vi.mocked((db as any).orderBy).mockResolvedValueOnce([{ id: 'log-1' }]);
      const result = await listMedicationLogs('user-1');
      expect(result).toEqual([{ id: 'log-1' }]);
      expect(db.where).toHaveBeenCalled();
    });

    it('should create medication log with subjectId', async () => {
      vi.mocked((db as any).limit).mockResolvedValueOnce([{ id: '1', subjectId: 'subject-1' }]);
      vi.mocked((db as any).returning).mockResolvedValueOnce([{ id: 'log-2', subjectId: 'subject-1' }]);
      const result = await createMedicationLog('user-1', { medicationId: '1' });
      expect(result).toEqual({ id: 'log-2', subjectId: 'subject-1' });
      expect(db.values).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-1',
          subjectId: 'subject-1',
          medicationId: '1',
        }),
      );
    });

    it('should update medication log', async () => {
      vi.mocked((db as any).returning).mockResolvedValueOnce([{ id: 'log-1' }]);
      const result = await updateMedicationLog('user-1', 'log-1', { notes: 'Updated' });
      expect(result).toEqual({ id: 'log-1' });
    });

    it('should delete medication log', async () => {
      vi.mocked((db as any).returning).mockResolvedValueOnce([{ id: 'log-1' }]);
      const result = await deleteMedicationLog('user-1', 'log-1');
      expect(result).toEqual({ id: 'log-1' });
    });
  });
});
