import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildServer } from '../../app.js';
import { isDatabaseReachable } from '../../test/db-helper.js';

const dbAvailable = await isDatabaseReachable();
import { db } from '../../db/client.js';
import { routineBlocks } from '../../db/schema.js';
import { eq } from 'drizzle-orm';
import { DEFAULT_USER_ID } from '@health-tracker/shared';

describe.runIf(dbAvailable)('Routine Module Routes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();
    // Clean routine blocks for default user
    await db.delete(routineBlocks).where(eq(routineBlocks.userId, DEFAULT_USER_ID));
  });

  afterAll(async () => {
    await db.delete(routineBlocks).where(eq(routineBlocks.userId, DEFAULT_USER_ID));
    if (app) await app.close();
  });

  it('GET /api/routine returns an empty list initially', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/routine',
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBe(0);
  });

  it('POST /api/routine creates a new routine block', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/routine',
      payload: {
        title: 'Trabalho Focado',
        area: 'work',
        daysOfWeek: [1, 2, 3, 4, 5],
        startTime: '09:00',
        endTime: '18:00',
        color: '#3B82F6',
        notes: 'Horário comercial',
      },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body).toHaveProperty('id');
    expect(body.title).toBe('Trabalho Focado');
    expect(body.area).toBe('work');
    expect(body.daysOfWeek).toEqual([1, 2, 3, 4, 5]);
    expect(body.startTime).toBe('09:00');
    expect(body.endTime).toBe('18:00');
  });

  it('POST /api/routine rejects equal startTime and endTime', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/routine',
      payload: {
        title: 'Inválido',
        area: 'study',
        daysOfWeek: [1],
        startTime: '10:00',
        endTime: '10:00',
      },
    });

    expect(res.statusCode).toBe(400);
  });

  it('GET /api/routine/summary calculates 168h weekly balance correctly', async () => {
    // We have 1 block: 09:00 - 18:00 (9 hours = 540 min) * 5 days = 45 hours (2700 min)
    const res = await app.inject({
      method: 'GET',
      url: '/api/routine/summary',
    });

    expect(res.statusCode).toBe(200);
    const summary = res.json();
    expect(summary.totalWeekHours).toBe(168);
    expect(summary.totalAllocatedHours).toBe(45);
    expect(summary.freeHours).toBe(123);
    expect(summary.freePercentage).toBeCloseTo((123 / 168) * 100, 1);

    const workArea = summary.areas.find((a: any) => a.area === 'work');
    expect(workArea).toBeDefined();
    expect(workArea.totalHours).toBe(45);
  });

  it('PUT /api/routine/:id updates an existing block', async () => {
    const listRes = await app.inject({
      method: 'GET',
      url: '/api/routine',
    });
    const block = listRes.json()[0];

    const updateRes = await app.inject({
      method: 'PUT',
      url: `/api/routine/${block.id}`,
      payload: {
        title: 'Trabalho Remoto',
        area: 'work',
        daysOfWeek: [1, 2, 3, 4],
        startTime: '08:30',
        endTime: '17:30',
      },
    });

    expect(updateRes.statusCode).toBe(200);
    const updated = updateRes.json();
    expect(updated.title).toBe('Trabalho Remoto');
    expect(updated.daysOfWeek).toEqual([1, 2, 3, 4]);
    expect(updated.startTime).toBe('08:30');
  });

  it('POST /api/routine/presets applies preset templates', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/routine/presets',
      payload: {
        presetId: 'standard',
        replaceExisting: true,
      },
    });

    expect(res.statusCode).toBe(201);
    const blocks = res.json();
    expect(blocks.length).toBeGreaterThan(3);

    // Verify summary after preset
    const summaryRes = await app.inject({
      method: 'GET',
      url: '/api/routine/summary',
    });
    expect(summaryRes.statusCode).toBe(200);
    const summary = summaryRes.json();
    expect(summary.totalAllocatedHours).toBeGreaterThan(50);
  });

  it('DELETE /api/routine/:id removes a block', async () => {
    const listRes = await app.inject({
      method: 'GET',
      url: '/api/routine',
    });
    const block = listRes.json()[0];

    const delRes = await app.inject({
      method: 'DELETE',
      url: `/api/routine/${block.id}`,
    });

    expect(delRes.statusCode).toBe(204);

    const checkRes = await app.inject({
      method: 'GET',
      url: '/api/routine',
    });
    const remainingIds = checkRes.json().map((b: any) => b.id);
    expect(remainingIds).not.toContain(block.id);
  });
});
