import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildServer } from '../../app.js';
import { isDatabaseReachable } from '../../test/db-helper.js';

const dbAvailable = await isDatabaseReachable();
import { db } from '../../db/client.js';
import { cycleLogs } from '../../db/schema.js';
import { eq } from 'drizzle-orm';
import { DEFAULT_USER_ID } from '@health-tracker/shared';

describe.runIf(dbAvailable)('Cycle Module Routes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();
    await db.delete(cycleLogs).where(eq(cycleLogs.userId, DEFAULT_USER_ID));
  });

  afterAll(async () => {
    await db.delete(cycleLogs).where(eq(cycleLogs.userId, DEFAULT_USER_ID));
    if (app) await app.close();
  });

  it('GET /api/cycle returns empty list initially', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/cycle',
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBe(0);
  });

  it('POST /api/cycle creates or updates a cycle day log (upsert)', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/cycle',
      payload: {
        date: '2026-10-20',
        flow: 'medium',
        cramps: 'moderate',
        symptoms: ['colica', 'dor_lombar'],
        notes: 'Início do fluxo menstrual',
      },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body).toHaveProperty('id');
    expect(body.date).toBe('2026-10-20');
    expect(body.flow).toBe('medium');
    expect(body.cramps).toBe('moderate');
    expect(body.symptoms).toEqual(['colica', 'dor_lombar']);

    // Upsert on the same date updates the existing log
    const resUpdate = await app.inject({
      method: 'POST',
      url: '/api/cycle',
      payload: {
        date: '2026-10-20',
        flow: 'heavy',
        cramps: 'severe',
        symptoms: ['colica'],
      },
    });

    expect(resUpdate.statusCode).toBe(201);
    const updatedBody = resUpdate.json();
    expect(updatedBody.id).toBe(body.id);
    expect(updatedBody.flow).toBe('heavy');
    expect(updatedBody.cramps).toBe('severe');
  });

  it('GET /api/cycle/predictions returns predictions based on logged cycles', async () => {
    // Add additional cycle days
    await app.inject({
      method: 'POST',
      url: '/api/cycle',
      payload: { date: '2026-10-21', flow: 'medium' },
    });
    await app.inject({
      method: 'POST',
      url: '/api/cycle',
      payload: { date: '2026-10-22', flow: 'light' },
    });

    const res = await app.inject({
      method: 'GET',
      url: '/api/cycle/predictions',
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body).toHaveProperty('totalCyclesRecorded');
    expect(body.totalCyclesRecorded).toBe(1);
    expect(body.lastPeriodStartDate).toBe('2026-10-20');
    expect(body.lastPeriodEndDate).toBe('2026-10-22');
    expect(body.averagePeriodLength).toBe(3);
    expect(body).toHaveProperty('currentPhase');
  });

  it('DELETE /api/cycle/:id removes the cycle log', async () => {
    const listRes = await app.inject({
      method: 'GET',
      url: '/api/cycle',
    });
    const items = listRes.json();
    expect(items.length).toBeGreaterThan(0);

    const deleteRes = await app.inject({
      method: 'DELETE',
      url: `/api/cycle/${items[0].id}`,
    });

    expect(deleteRes.statusCode).toBe(200);
    expect(deleteRes.json()).toEqual({ success: true });
  });
});
