import { beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import { db } from '../../db/client.js';
import {
  batchToggleLed,
  createPlant,
  createPlantLog,
  deletePlant,
  deletePlantLog,
  getPlantById,
  listPlants,
  updatePlant,
  uploadPlantPhoto,
} from './plants.service.js';

vi.mock('../../db/client.js', () => ({
  db: {
    query: {
      users: { findFirst: vi.fn(), findMany: vi.fn() },
      plants: { findFirst: vi.fn(), findMany: vi.fn() },
      plantLogs: { findFirst: vi.fn(), findMany: vi.fn() },
    },
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    returning: vi.fn(),
    transaction: vi.fn(),
  },
}));

vi.mock('../../lib/uploads.js', () => ({
  getUploadsDir: vi.fn().mockReturnValue('/tmp/test-uploads/plants'),
  ensureUploadsDir: vi.fn().mockResolvedValue('/tmp/test-uploads/plants'),
}));

describe('Plants Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(fs.promises, 'writeFile').mockResolvedValue(undefined);
    vi.spyOn(fs.promises, 'unlink').mockResolvedValue(undefined);
    vi.mocked(db.query.users.findFirst).mockResolvedValue({
      familyId: 'fam-1',
    } as any);
    vi.mocked(db.query.users.findMany).mockResolvedValue([
      { id: 'user-1', name: 'Member A', avatarUrl: null },
    ] as any);
  });

  it('uploadPlantPhoto rejects unsupported MIME types and saves valid images', async () => {
    const invalid = await uploadPlantPhoto({
      buffer: Buffer.from('pdf'),
      filename: 'doc.pdf',
      mimetype: 'application/pdf',
    });
    expect(invalid).toEqual({ error: 'invalid_type' });
    expect(fs.promises.writeFile).not.toHaveBeenCalled();

    const valid = await uploadPlantPhoto({
      buffer: Buffer.from('img'),
      filename: 'planta.png',
      mimetype: 'image/png',
    });
    expect('photoUrl' in valid).toBe(true);
    if ('photoUrl' in valid) {
      expect(valid.photoUrl).toMatch(/^\/uploads\/plants\/.+\.png$/);
    }
    expect(fs.promises.writeFile).toHaveBeenCalledTimes(1);
  });

  it('listPlants returns enriched summaries (watering, nutrient, LED, first/last photo)', async () => {
    vi.mocked(db.query.plants.findMany).mockResolvedValueOnce([
      {
        id: 'plant-1',
        userId: 'user-1',
        familyId: 'fam-1',
        createdByUserId: 'user-1',
        name: 'Manjericão',
        species: 'Ocimum basilicum',
        environment: 'indoor',
        startedAt: '2026-11-01T10:00:00.000Z',
        coverPhotoUrl: null,
        phase: 'vegetative',
        phaseStartedAt: '2026-11-10T10:00:00.000Z',
        photoperiod: '18/6',
        customPhotoperiod: null,
        ledOnTime: '07:00',
        ledOffTime: '01:00',
        notes: 'Gosta de sol da manhã',
        createdAt: '2026-11-01T10:00:00.000Z',
        updatedAt: '2026-11-20T10:00:00.000Z',
      },
    ] as any);

    vi.mocked(db.query.plantLogs.findMany).mockResolvedValueOnce([
      {
        id: 'log-4',
        plantId: 'plant-1',
        userId: 'user-1',
        createdByUserId: 'user-1',
        eventType: 'led_on',
        plantPhase: 'vegetative',
        loggedAt: '2026-11-21T07:00:00.000Z',
        createdAt: '2026-11-21T07:00:00.000Z',
      },
      {
        id: 'log-3',
        plantId: 'plant-1',
        userId: 'user-1',
        createdByUserId: 'user-1',
        eventType: 'photo_update',
        plantPhase: 'vegetative',
        loggedAt: '2026-11-20T12:00:00.000Z',
        photoUrl: '/uploads/plants/day20.jpg',
        createdAt: '2026-11-20T12:00:00.000Z',
      },
      {
        id: 'log-2',
        plantId: 'plant-1',
        userId: 'user-1',
        createdByUserId: 'user-1',
        eventType: 'watering',
        plantPhase: 'vegetative',
        loggedAt: '2026-11-19T09:00:00.000Z',
        waterVolumeMl: 400,
        createdAt: '2026-11-19T09:00:00.000Z',
      },
      {
        id: 'log-1',
        plantId: 'plant-1',
        userId: 'user-1',
        createdByUserId: 'user-1',
        eventType: 'photo_update',
        plantPhase: 'seedling',
        loggedAt: '2026-11-02T12:00:00.000Z',
        photoUrl: '/uploads/plants/day1.jpg',
        createdAt: '2026-11-02T12:00:00.000Z',
      },
    ] as any);

    const result = await listPlants('user-1');

    expect(result).toHaveLength(1);
    expect(result[0].logsCount).toBe(4);
    expect(result[0].latestLedLog?.id).toBe('log-4');
    expect(result[0].latestWateringLog?.id).toBe('log-2');
    expect(result[0].latestNutrientLog).toBeNull();
    expect(result[0].latestPhotoLog?.id).toBe('log-3');
    expect(result[0].firstPhotoLog?.id).toBe('log-1');
  });

  it('createPlant initializes phaseStartedAt from startedAt and assigns familyId', async () => {
    const returningMock = vi.fn().mockResolvedValueOnce([
      {
        id: 'plant-1',
        userId: 'user-1',
        familyId: 'fam-1',
        createdByUserId: 'user-1',
        name: 'Tomate Cereja',
        environment: 'indoor',
        startedAt: '2026-11-01T10:00:00.000Z',
        phase: 'germination',
        phaseStartedAt: '2026-11-01T10:00:00.000Z',
        photoperiod: '18/6',
        customPhotoperiod: null,
      },
    ]);
    vi.mocked(db.insert).mockReturnValueOnce({
      values: vi.fn().mockReturnValueOnce({ returning: returningMock }),
    } as any);

    const created = await createPlant('user-1', {
      name: 'Tomate Cereja',
      startedAt: '2026-11-01T10:00:00.000Z',
      environment: 'indoor',
      phase: 'germination',
      photoperiod: '18/6',
    });

    expect(created.familyId).toBe('fam-1');
    expect(created.phaseStartedAt).toBe('2026-11-01T10:00:00.000Z');
  });

  it('updatePlant automatically updates phaseStartedAt when phase changes and deletes unreferenced old cover', async () => {
    vi.mocked(db.query.plants.findFirst)
      .mockResolvedValueOnce({
        id: 'plant-1',
        userId: 'user-1',
        familyId: 'fam-1',
        phase: 'seedling',
        phaseStartedAt: '2026-11-01T10:00:00.000Z',
        coverPhotoUrl: '/uploads/plants/old-cover.jpg',
      } as any)
      .mockResolvedValueOnce(undefined); // not referenced as cover anymore

    vi.mocked(db.query.plantLogs.findFirst).mockResolvedValueOnce(undefined);

    const setSpy = vi.fn().mockReturnValue({
      where: vi.fn().mockReturnValue({
        returning: vi.fn().mockResolvedValueOnce([
          {
            id: 'plant-1',
            phase: 'vegetative',
            coverPhotoUrl: '/uploads/plants/new-cover.jpg',
          },
        ]),
      }),
    });
    vi.mocked(db.update).mockReturnValueOnce({ set: setSpy } as any);

    const updated = await updatePlant('user-1', 'plant-1', {
      phase: 'vegetative',
      coverPhotoUrl: '/uploads/plants/new-cover.jpg',
    });

    expect(updated?.phase).toBe('vegetative');
    const setArg = setSpy.mock.calls[0][0];
    expect(setArg.phaseStartedAt).toBeDefined();
    expect(fs.promises.unlink).toHaveBeenCalledTimes(1);
  });

  it('deletePlant deletes cascade and unlinks unique photos from cover and logs', async () => {
    vi.mocked(db.query.plants.findFirst).mockResolvedValueOnce({
      id: 'plant-1',
      coverPhotoUrl: '/uploads/plants/shared.jpg',
    } as any);
    vi.mocked(db.query.plantLogs.findMany).mockResolvedValueOnce([
      { photoUrl: '/uploads/plants/shared.jpg' },
      { photoUrl: '/uploads/plants/evolution-2.jpg' },
      { photoUrl: null },
    ] as any);
    vi.mocked(db.delete).mockReturnValueOnce({
      where: vi.fn().mockReturnValueOnce({
        returning: vi.fn().mockResolvedValueOnce([{ id: 'plant-1' }]),
      }),
    } as any);

    const deleted = await deletePlant('user-1', 'plant-1');
    expect(deleted).toEqual({ id: 'plant-1' });
    expect(fs.promises.unlink).toHaveBeenCalledTimes(2);
  });

  it('createPlantLog snapshots current plant phase and sets cover when setAsCoverPhoto is true', async () => {
    const insertedRow = {
      id: 'log-1',
      plantId: 'plant-1',
      userId: 'user-1',
      familyId: 'fam-1',
      createdByUserId: 'user-1',
      eventType: 'photo_update',
      plantPhase: 'flowering',
      loggedAt: '2026-11-21T10:00:00.000Z',
      photoUrl: '/uploads/plants/flower.jpg',
      createdAt: '2026-11-21T10:00:00.000Z',
    };

    const plantUpdateSetSpy = vi.fn().mockReturnValue({
      where: vi.fn().mockResolvedValue(undefined),
    });

    vi.mocked(db.transaction).mockImplementationOnce(async (cb: any) => {
      const tx = {
        query: {
          plants: {
            findFirst: vi.fn().mockResolvedValueOnce({
              id: 'plant-1',
              phase: 'flowering',
              coverPhotoUrl: '/uploads/plants/old.jpg',
            }),
          },
        },
        insert: vi.fn().mockReturnValueOnce({
          values: vi.fn().mockReturnValueOnce({
            returning: vi.fn().mockResolvedValueOnce([insertedRow]),
          }),
        }),
        update: vi.fn().mockReturnValueOnce({
          set: plantUpdateSetSpy,
        }),
      };
      return cb(tx);
    });

    const created = await createPlantLog('user-1', 'plant-1', {
      eventType: 'photo_update',
      photoUrl: '/uploads/plants/flower.jpg',
      setAsCoverPhoto: true,
    });

    expect(created?.plantPhase).toBe('flowering');
    expect(created?.createdByUser?.name).toBe('Member A');
    expect(plantUpdateSetSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        coverPhotoUrl: '/uploads/plants/flower.jpg',
      }),
    );
  });

  it('deletePlantLog preserves file on disk if still referenced as plant coverPhotoUrl', async () => {
    vi.mocked(db.transaction).mockImplementationOnce(async (cb: any) => {
      const tx = {
        query: {
          plants: {
            findFirst: vi.fn().mockResolvedValueOnce({ id: 'plant-1' }),
          },
        },
        delete: vi.fn().mockReturnValueOnce({
          where: vi.fn().mockReturnValueOnce({
            returning: vi.fn().mockResolvedValueOnce([
              { id: 'log-1', photoUrl: '/uploads/plants/cover.jpg' },
            ]),
          }),
        }),
        update: vi.fn().mockReturnValueOnce({
          set: vi.fn().mockReturnValueOnce({
            where: vi.fn().mockResolvedValue(undefined),
          }),
        }),
      };
      return cb(tx);
    });

    // Cover still points to /uploads/plants/cover.jpg
    vi.mocked(db.query.plants.findFirst).mockResolvedValueOnce({
      id: 'plant-1',
    } as any);

    const deleted = await deletePlantLog('user-1', 'plant-1', 'log-1');
    expect(deleted).not.toBeNull();
    expect(fs.promises.unlink).not.toHaveBeenCalled();
  });

  it('batchToggleLed inserts led_on logs for all active indoor plants in transaction', async () => {
    const insertedLogs = [
      {
        id: 'log-a',
        plantId: 'p1',
        userId: 'user-1',
        familyId: 'fam-1',
        createdByUserId: 'user-1',
        eventType: 'led_on',
        plantPhase: 'vegetative',
        loggedAt: '2026-11-21T07:00:00.000Z',
        createdAt: '2026-11-21T07:00:00.000Z',
      },
      {
        id: 'log-b',
        plantId: 'p2',
        userId: 'user-1',
        familyId: 'fam-1',
        createdByUserId: 'user-1',
        eventType: 'led_on',
        plantPhase: 'flowering',
        loggedAt: '2026-11-21T07:00:00.000Z',
        createdAt: '2026-11-21T07:00:00.000Z',
      },
    ];

    vi.mocked(db.transaction).mockImplementationOnce(async (cb: any) => {
      const tx = {
        query: {
          plants: {
            findMany: vi.fn().mockResolvedValueOnce([
              { id: 'p1', phase: 'vegetative' },
              { id: 'p2', phase: 'flowering' },
            ]),
          },
        },
        insert: vi.fn().mockReturnValueOnce({
          values: vi.fn().mockReturnValueOnce({
            returning: vi.fn().mockResolvedValueOnce(insertedLogs),
          }),
        }),
        update: vi.fn().mockReturnValueOnce({
          set: vi.fn().mockReturnValueOnce({
            where: vi.fn().mockResolvedValue(undefined),
          }),
        }),
      };
      return cb(tx);
    });

    const res = await batchToggleLed('user-1', {
      action: 'led_on',
      loggedAt: '2026-11-21T07:00:00.000Z',
    });

    expect(res.updatedCount).toBe(2);
    expect(res.action).toBe('led_on');
    expect(res.logs).toHaveLength(2);
    expect(res.logs[0].createdByUser?.name).toBe('Member A');
  });

  it('getPlantById returns null when plant is not found in family scope', async () => {
    vi.mocked(db.query.plants.findFirst).mockResolvedValueOnce(undefined);
    const result = await getPlantById('user-1', 'missing-id');
    expect(result).toBeNull();
  });
});
