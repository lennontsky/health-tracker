import { describe, it, expect, vi, beforeEach } from 'vitest';
import { 
  listMedications, 
  createMedication, 
  updateMedication, 
  deleteMedication,
  listMedicationLogs,
  createMedicationLog,
  updateMedicationLog,
  deleteMedicationLog,
  getFamilyMedicationsOverview
} from './medications.service.js';
import { db } from '../../db/client.js';
import * as familyService from '../family/family.service.js';

vi.mock('../family/family.service.js', () => {
  return {
    getFamilyDirectory: vi.fn(),
  };
});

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

  describe('getFamilyMedicationsOverview', () => {
    it('should return consolidated family overview with progress and completion', async () => {
      vi.mocked(familyService.getFamilyDirectory).mockResolvedValueOnce({
        currentUser: { id: 'user-1', name: 'Alice' } as any,
        familyId: 'fam-1',
        familyUsers: [
          { id: 'user-1', name: 'Alice', role: 'admin' } as any,
          { id: 'user-2', name: 'Bob', role: 'member' } as any,
        ],
        familyDeps: [
          { id: 'pet-1', name: 'Rex', type: 'pet' } as any,
        ],
        subjectMap: new Map([
          ['user-1', { id: 'user-1', name: 'Alice', type: 'member' }],
          ['user-2', { id: 'user-2', name: 'Bob', type: 'member' }],
          ['pet-1', { id: 'pet-1', name: 'Rex', type: 'pet' }],
        ]),
      });

      const mockFamilyMeds = [
        {
          id: 'med-1',
          userId: 'user-1',
          subjectId: 'user-1',
          name: 'Sertralina',
          dosage: '50mg',
          scheduledTime: '08:00',
          dosesPerDay: 1,
        },
        {
          id: 'med-2',
          userId: 'user-2',
          subjectId: 'user-2',
          name: 'Losartana',
          dosage: '50mg',
          scheduledTime: '09:00',
          dosesPerDay: 2,
        },
        {
          id: 'med-3',
          userId: 'user-1',
          subjectId: 'pet-1',
          name: 'Apoquel',
          dosage: '16mg',
          scheduledTime: '12:00',
          dosesPerDay: 1,
        },
      ];

      // Logs: Alice took med-1 (1/1), Bob took med-2 once (1/2), Rex took 0 (0/1)
      const mockTodayLogs = [
        { medicationId: 'med-1' },
        { medicationId: 'med-2' },
      ];

      vi.mocked((db as any).orderBy).mockResolvedValueOnce(mockFamilyMeds);
      vi.mocked((db as any).where).mockReturnValueOnce({
        orderBy: vi.fn().mockResolvedValueOnce(mockFamilyMeds),
      });
      // The second select queries medicationLogs where(...)
      let selectCount = 0;
      (db.select as any).mockImplementation(() => {
        selectCount++;
        const chain: any = {
          from: vi.fn().mockReturnThis(),
          where: vi.fn().mockImplementation(() => {
            if (selectCount === 2) return Promise.resolve(mockTodayLogs);
            return chain;
          }),
          orderBy: vi.fn().mockImplementation(() => {
            if (selectCount === 1) return Promise.resolve(mockFamilyMeds);
            return Promise.resolve([]);
          }),
        };
        return chain;
      });

      const result = await getFamilyMedicationsOverview('user-1', '2026-10-04');

      expect(result.date).toBe('2026-10-04');
      expect(result.members).toHaveLength(3);

      // Alice (user-1)
      const alice = result.members.find((m) => m.subjectId === 'user-1');
      expect(alice).toBeDefined();
      expect(alice?.subjectName).toBe('Alice');
      expect(alice?.subjectType).toBe('member');
      expect(alice?.totalDosesExpected).toBe(1);
      expect(alice?.totalDosesTaken).toBe(1);
      expect(alice?.allCompleted).toBe(true);
      expect(alice?.medications[0].isCompleted).toBe(true);

      // Bob (user-2)
      const bob = result.members.find((m) => m.subjectId === 'user-2');
      expect(bob).toBeDefined();
      expect(bob?.subjectName).toBe('Bob');
      expect(bob?.subjectType).toBe('member');
      expect(bob?.totalDosesExpected).toBe(2);
      expect(bob?.totalDosesTaken).toBe(1);
      expect(bob?.allCompleted).toBe(false);
      expect(bob?.medications[0].isCompleted).toBe(false);

      // Rex (pet-1)
      const rex = result.members.find((m) => m.subjectId === 'pet-1');
      expect(rex).toBeDefined();
      expect(rex?.subjectName).toBe('Rex');
      expect(rex?.subjectType).toBe('pet');
      expect(rex?.totalDosesExpected).toBe(1);
      expect(rex?.totalDosesTaken).toBe(0);
      expect(rex?.allCompleted).toBe(false);
    });

    it('should return empty members if family directory is empty', async () => {
      vi.mocked(familyService.getFamilyDirectory).mockResolvedValueOnce({
        currentUser: null,
        familyId: null,
        familyUsers: [],
        familyDeps: [],
        subjectMap: new Map(),
      });

      const result = await getFamilyMedicationsOverview('user-empty', '2026-10-04');
      expect(result.date).toBe('2026-10-04');
      expect(result.members).toEqual([]);
    });

    it('should ignore asNeeded medications in totalDosesExpected calculation', async () => {
      vi.mocked(familyService.getFamilyDirectory).mockResolvedValueOnce({
        currentUser: { id: 'user-1', name: 'Alice', type: 'member' },
        familyId: 'fam-1',
        familyUsers: [{ id: 'user-1', name: 'Alice', familyId: 'fam-1' }],
        familyDeps: [],
        subjectMap: new Map([['user-1', { id: 'user-1', name: 'Alice', type: 'member' }]]),
      });

      const mockFamilyMeds = [
        {
          id: 'med-routine',
          userId: 'user-1',
          subjectId: 'user-1',
          name: 'Sertralina',
          dosage: '50mg',
          scheduledTime: '08:00',
          dosesPerDay: 1,
          isAsNeeded: false,
        },
        {
          id: 'med-sos',
          userId: 'user-1',
          subjectId: 'user-1',
          name: 'Dipirona',
          dosage: '500mg',
          scheduledTime: '',
          dosesPerDay: 1,
          isAsNeeded: true,
        },
      ];

      // Alice tomou a Sertralina (rotina), mas não tomou a Dipirona (SOS)
      const mockTodayLogs = [{ medicationId: 'med-routine' }];

      let selectCount = 0;
      (db.select as any).mockImplementation(() => {
        selectCount++;
        const chain: any = {
          from: vi.fn().mockReturnThis(),
          where: vi.fn().mockImplementation(() => {
            if (selectCount === 2) return Promise.resolve(mockTodayLogs);
            return chain;
          }),
          orderBy: vi.fn().mockImplementation(() => {
            if (selectCount === 1) return Promise.resolve(mockFamilyMeds);
            return Promise.resolve([]);
          }),
        };
        return chain;
      });

      const result = await getFamilyMedicationsOverview('user-1', '2026-10-04');
      const alice = result.members[0];

      expect(alice.totalDosesExpected).toBe(1); // apenas Sertralina conta
      expect(alice.totalDosesTaken).toBe(1);
      expect(alice.allCompleted).toBe(true); // não fica pendente por causa do SOS
      expect(alice.medications).toHaveLength(2);
      expect(alice.medications.find((m) => m.id === 'med-sos')?.isAsNeeded).toBe(true);
    });
  });
});
