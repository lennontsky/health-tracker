import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { eq } from 'drizzle-orm';
import { DEFAULT_USER_ID } from '@health-tracker/shared';
import { buildServer } from '../../app.js';
import { isDatabaseReachable } from '../../test/db-helper.js';

const dbAvailable = await isDatabaseReachable();
import { db } from '../../db/client.js';
import { plantLogs, plants } from '../../db/schema.js';

describe.runIf(dbAvailable)('Plants Module Routes', () => {
  let app: FastifyInstance;
  let indoorPlantId = '';
  let outdoorPlantId = '';

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();
    await db.delete(plantLogs).where(eq(plantLogs.userId, DEFAULT_USER_ID));
    await db.delete(plants).where(eq(plants.userId, DEFAULT_USER_ID));
  });

  afterAll(async () => {
    await db.delete(plantLogs).where(eq(plantLogs.userId, DEFAULT_USER_ID));
    await db.delete(plants).where(eq(plants.userId, DEFAULT_USER_ID));
    if (app) await app.close();
  });

  it('GET /api/plants returns empty array initially', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/plants',
    });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual([]);
  });

  it('POST /api/plants validates customPhotoperiod and creates indoor & outdoor plants', async () => {
    const invalidRes = await app.inject({
      method: 'POST',
      url: '/api/plants',
      payload: {
        name: 'Inválida',
        photoperiod: 'custom',
      },
    });
    expect(invalidRes.statusCode).toBe(400);

    const indoorRes = await app.inject({
      method: 'POST',
      url: '/api/plants',
      payload: {
        name: 'Manjericão Indoor',
        species: 'Ocimum basilicum',
        environment: 'indoor',
        phase: 'vegetative',
        photoperiod: '18/6',
        ledOnTime: '07:00',
        ledOffTime: '01:00',
        notes: 'Responder bem a regas moderadas',
      },
    });
    expect(indoorRes.statusCode).toBe(201);
    const indoor = indoorRes.json();
    indoorPlantId = indoor.id;
    expect(indoor.environment).toBe('indoor');
    expect(indoor.phaseStartedAt).toBe(indoor.startedAt);

    const outdoorRes = await app.inject({
      method: 'POST',
      url: '/api/plants',
      payload: {
        name: 'Alecrim Varanda',
        environment: 'outdoor',
        phase: 'seedling',
        photoperiod: 'natural',
      },
    });
    expect(outdoorRes.statusCode).toBe(201);
    outdoorPlantId = outdoorRes.json().id;
  });

  it('POST /api/plants/:id/logs creates watering and photo_update logs and promotes cover', async () => {
    const waterRes = await app.inject({
      method: 'POST',
      url: `/api/plants/${indoorPlantId}/logs`,
      payload: {
        eventType: 'watering',
        waterVolumeMl: 350,
        notes: 'pH 6.3',
      },
    });
    expect(waterRes.statusCode).toBe(201);
    expect(waterRes.json().plantPhase).toBe('vegetative');

    const photoRes = await app.inject({
      method: 'POST',
      url: `/api/plants/${indoorPlantId}/logs`,
      payload: {
        eventType: 'photo_update',
        heightCm: 18.5,
        photoUrl: '/uploads/plants/test-mock.jpg',
        setAsCoverPhoto: true,
        notes: 'Primeiro registro',
      },
    });
    expect(photoRes.statusCode).toBe(201);

    const detailRes = await app.inject({
      method: 'GET',
      url: `/api/plants/${indoorPlantId}`,
    });
    expect(detailRes.statusCode).toBe(200);
    const detail = detailRes.json();
    expect(detail.coverPhotoUrl).toBe('/uploads/plants/test-mock.jpg');
    expect(detail.logs).toHaveLength(2);
  });

  it('POST /api/plants/led/batch toggles LED only on active indoor plants', async () => {
    const batchRes = await app.inject({
      method: 'POST',
      url: '/api/plants/led/batch',
      payload: {
        action: 'led_on',
        loggedAt: '2026-11-21T07:00:00.000Z',
      },
    });

    expect(batchRes.statusCode).toBe(201);
    const body = batchRes.json();
    expect(body.updatedCount).toBe(1);
    expect(body.logs[0].plantId).toBe(indoorPlantId);

    const listRes = await app.inject({
      method: 'GET',
      url: '/api/plants',
    });
    const list = listRes.json();
    const indoorSummary = list.find((p: any) => p.id === indoorPlantId);
    const outdoorSummary = list.find((p: any) => p.id === outdoorPlantId);
    expect(indoorSummary.latestLedLog.eventType).toBe('led_on');
    expect(outdoorSummary.latestLedLog).toBeNull();
  });

  it('PATCH /api/plants/:id archives plant and GET ?includeArchived=true returns it', async () => {
    const patchRes = await app.inject({
      method: 'PATCH',
      url: `/api/plants/${outdoorPlantId}`,
      payload: { phase: 'archived' },
    });
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.json().phase).toBe('archived');

    const activeRes = await app.inject({
      method: 'GET',
      url: '/api/plants',
    });
    expect(activeRes.json()).toHaveLength(1);

    const allRes = await app.inject({
      method: 'GET',
      url: '/api/plants?includeArchived=true',
    });
    expect(allRes.json()).toHaveLength(2);
  });

  it('DELETE /api/plants/:id removes plant and returns 404 on subsequent GET', async () => {
    const delRes = await app.inject({
      method: 'DELETE',
      url: `/api/plants/${indoorPlantId}`,
    });
    expect(delRes.statusCode).toBe(204);

    const getRes = await app.inject({
      method: 'GET',
      url: `/api/plants/${indoorPlantId}`,
    });
    expect(getRes.statusCode).toBe(404);
  });
});
