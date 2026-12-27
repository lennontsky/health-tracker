import { describe, expect, it } from 'vitest';
import {
  backupDataSchema,
  restoreBackupInputSchema,
  restoreModeSchema,
} from './backup.schema.js';

describe('Backup & Restore Schemas', () => {
  it('validates a valid backupData payload', () => {
    const rawBackup = {
      version: 1,
      exportedAt: '2026-10-08T00:00:00.000Z',
      data: {
        families: [
          { id: 'fam-1', name: 'Família Silva', createdAt: '2026-10-01T00:00:00.000Z' },
        ],
        users: [
          {
            id: 'user-1',
            familyId: 'fam-1',
            name: 'Member A',
            role: 'admin',
            createdAt: '2026-10-01T00:00:00.000Z',
          },
        ],
      },
    };

    const parsed = backupDataSchema.safeParse(rawBackup);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.version).toBe(1);
      expect(parsed.data.data.families).toHaveLength(1);
      expect(parsed.data.data.users).toHaveLength(1);
      // All other tables should default to empty arrays
      expect(parsed.data.data.events).toEqual([]);
      expect(parsed.data.data.medications).toEqual([]);
      expect(parsed.data.data.financeTransactions).toEqual([]);
      expect(parsed.data.data.plants).toEqual([]);
      expect(parsed.data.data.plantLogs).toEqual([]);
    }
  });

  it('validates backup payload with plants and plantLogs', () => {
    const rawBackup = {
      version: 1,
      exportedAt: '2026-11-21T00:00:00.000Z',
      data: {
        plants: [
          {
            id: 'plant-1',
            userId: 'user-1',
            familyId: 'fam-1',
            name: 'Manjericão',
            environment: 'indoor',
            startedAt: '2026-11-01T10:00:00.000Z',
            phase: 'vegetative',
            phaseStartedAt: '2026-11-10T10:00:00.000Z',
            photoperiod: '18/6',
            createdAt: '2026-11-01T10:00:00.000Z',
            updatedAt: '2026-11-10T10:00:00.000Z',
          },
        ],
        plantLogs: [
          {
            id: 'log-1',
            plantId: 'plant-1',
            userId: 'user-1',
            eventType: 'watering',
            plantPhase: 'vegetative',
            loggedAt: '2026-11-15T09:00:00.000Z',
            waterVolumeMl: 300,
            createdAt: '2026-11-15T09:00:00.000Z',
          },
        ],
      },
    };

    const parsed = backupDataSchema.safeParse(rawBackup);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.data.plants).toHaveLength(1);
      expect(parsed.data.data.plantLogs).toHaveLength(1);
    }
  });

  it('coerces booleans and json arrays safely', () => {
    const rawBackup = {
      version: 1,
      exportedAt: '2026-10-08T00:00:00.000Z',
      data: {
        tags: [
          {
            id: 'tag-1',
            userId: 'user-1',
            name: 'Saúde',
            color: '#ff0000',
            isSystem: 1, // number coerced to boolean
            createdAt: '2026-10-01T00:00:00.000Z',
          },
        ],
        moodLogs: [
          {
            id: 'mood-1',
            userId: 'user-1',
            score: 3,
            tags: '["feliz","disposto"]', // string coerced to string[]
            loggedAt: '2026-10-01T12:00:00.000Z',
          },
        ],
      },
    };

    const parsed = backupDataSchema.safeParse(rawBackup);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.data.tags[0].isSystem).toBe(true);
      expect(parsed.data.data.moodLogs[0].tags).toEqual(['feliz', 'disposto']);
    }
  });

  it('validates restoreModeSchema', () => {
    expect(restoreModeSchema.safeParse('replace').success).toBe(true);
    expect(restoreModeSchema.safeParse('merge').success).toBe(true);
    expect(restoreModeSchema.safeParse('other').success).toBe(false);
  });

  it('validates restoreBackupInputSchema with default mode replace', () => {
    const payload = {
      backup: {
        version: 1,
        exportedAt: '2026-10-08T00:00:00.000Z',
        data: {},
      },
    };

    const parsed = restoreBackupInputSchema.safeParse(payload);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.mode).toBe('replace');
    }
  });

  it('rejects payload with invalid mode or missing backup', () => {
    const invalid = {
      mode: 'invalid_mode',
      backup: {},
    };

    const parsed = restoreBackupInputSchema.safeParse(invalid);
    expect(parsed.success).toBe(false);
  });
});
