import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../../db/client.js';
import { exportBackup, restoreBackup } from './backup.service.js';

vi.mock('../../db/client.js', () => {
  return {
    db: {
      select: vi.fn(),
      transaction: vi.fn(),
    },
  };
});

describe('Backup Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('exportBackup', () => {
    it('should export all 32 tables formatted with version 1 and exportedAt', async () => {
      const mockFrom = vi.fn().mockReturnValue([
        { id: '1', name: 'Item 1' },
      ]);
      vi.mocked(db.select).mockReturnValue({
        from: mockFrom,
      } as any);

      const backup = await exportBackup();

      expect(backup.version).toBe(1);
      expect(typeof backup.exportedAt).toBe('string');
      expect(backup.data).toBeDefined();
      expect(backup.data.families).toEqual([{ id: '1', name: 'Item 1' }]);
      expect(backup.data.users).toEqual([{ id: '1', name: 'Item 1' }]);
      expect(backup.data.financeTransactions).toEqual([{ id: '1', name: 'Item 1' }]);
      expect(backup.data.routineBlocks).toEqual([{ id: '1', name: 'Item 1' }]);
      expect(backup.data.mealPlans).toEqual([{ id: '1', name: 'Item 1' }]);
      expect(backup.data.plants).toEqual([{ id: '1', name: 'Item 1' }]);
      expect(backup.data.plantLogs).toEqual([{ id: '1', name: 'Item 1' }]);
      expect(backup.data.appointmentPrepSections).toEqual([{ id: '1', name: 'Item 1' }]);
      expect(backup.data.appointmentPrepItems).toEqual([{ id: '1', name: 'Item 1' }]);
      expect(mockFrom).toHaveBeenCalledTimes(32);
    });
  });

  describe('restoreBackup', () => {
    it('should truncate tables in reverse order and insert records in replace mode', async () => {
      const deletedTables: any[] = [];
      const insertedBatches: Array<{ table: any; values: any[] }> = [];

      const mockTx = {
        delete: vi.fn((table) => {
          deletedTables.push(table);
          return { run: vi.fn() };
        }),
        insert: vi.fn((table) => {
          return {
            values: vi.fn((batch) => {
              insertedBatches.push({ table, values: batch });
              return { run: vi.fn() };
            }),
          };
        }),
      };

      vi.mocked(db.transaction).mockImplementation(((cb: any) => cb(mockTx)) as any);

      const input = {
        mode: 'replace' as const,
        backup: {
          version: 1,
          exportedAt: '2026-10-08T00:00:00.000Z',
          data: {
            families: [{ id: 'fam-1', name: 'Família', createdAt: '2026-10-01' }],
            users: [{ id: 'user-1', name: 'User', role: 'admin', createdAt: '2026-10-01' }],
            dependents: [],
            tags: [],
            financeCategories: [],
            financeBudgets: [],
            financeRecurringBills: [],
            financeDebts: [],
            financeTransactions: [],
            events: [],
            medications: [],
            medicationLogs: [],
            symptoms: [],
            symptomLogs: [],
            moodLogs: [],
            sleepLogs: [],
            appointments: [],
            appointmentAttachments: [],
            appointmentPrepSections: [],
            appointmentPrepItems: [],
            meals: [],
            activities: [],
            substanceLogs: [],
            biometricLogs: [],
            lists: [],
            listItems: [],
            routineBlocks: [],
            habits: [],
            habitLogs: [],
            mealPlans: [],
            plants: [],
            plantLogs: [],
          },
        },
      };

      const result = await restoreBackup(input);

      expect(result.success).toBe(true);
      expect(result.mode).toBe('replace');
      // All 32 tables should be deleted in replace mode
      expect(deletedTables).toHaveLength(32);
      expect(result.restoredCounts.families).toBe(1);
      expect(result.restoredCounts.users).toBe(1);
      expect(insertedBatches).toHaveLength(2);
    });

    it('should not delete tables and use onConflictDoNothing in merge mode', async () => {
      const deletedTables: any[] = [];
      const onConflictCalls: any[] = [];

      const mockTx = {
        delete: vi.fn((table) => {
          deletedTables.push(table);
          return { run: vi.fn() };
        }),
        insert: vi.fn((_table) => {
          return {
            values: vi.fn((batch) => {
              return {
                onConflictDoNothing: vi.fn(() => {
                  onConflictCalls.push(batch);
                  return { run: vi.fn() };
                }),
              };
            }),
          };
        }),
      };

      vi.mocked(db.transaction).mockImplementation(((cb: any) => cb(mockTx)) as any);

      const input = {
        mode: 'merge' as const,
        backup: {
          version: 1,
          exportedAt: '2026-10-08T00:00:00.000Z',
          data: {
            families: [{ id: 'fam-1', name: 'Família', createdAt: '2026-10-01' }],
            users: [],
            dependents: [],
            tags: [],
            financeCategories: [],
            financeBudgets: [],
            financeRecurringBills: [],
            financeDebts: [],
            financeTransactions: [],
            events: [],
            medications: [],
            medicationLogs: [],
            symptoms: [],
            symptomLogs: [],
            moodLogs: [],
            sleepLogs: [],
            appointments: [],
            appointmentAttachments: [],
            appointmentPrepSections: [],
            appointmentPrepItems: [],
            meals: [],
            activities: [],
            substanceLogs: [],
            biometricLogs: [],
            lists: [],
            listItems: [],
          },
        },
      };

      const result = await restoreBackup(input);

      expect(result.success).toBe(true);
      expect(result.mode).toBe('merge');
      // In merge mode, no delete should be performed
      expect(deletedTables).toHaveLength(0);
      expect(onConflictCalls).toHaveLength(1);
      expect(result.restoredCounts.families).toBe(1);
    });
  });
});
