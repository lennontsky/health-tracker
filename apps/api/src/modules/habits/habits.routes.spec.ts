import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildServer } from '../../app.js';
import { isDatabaseReachable } from '../../test/db-helper.js';

const dbAvailable = await isDatabaseReachable();
import { db } from '../../db/client.js';
import { habitLogs, habits } from '../../db/schema.js';
import { eq } from 'drizzle-orm';
import { DEFAULT_USER_ID } from '@health-tracker/shared';
import { getTodayDateString } from './habits.service.js';

describe.runIf(dbAvailable)('Habits Module Routes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();
    await db.delete(habitLogs).where(eq(habitLogs.userId, DEFAULT_USER_ID));
    await db.delete(habits).where(eq(habits.userId, DEFAULT_USER_ID));
  });

  afterAll(async () => {
    await db.delete(habitLogs).where(eq(habitLogs.userId, DEFAULT_USER_ID));
    await db.delete(habits).where(eq(habits.userId, DEFAULT_USER_ID));
    if (app) await app.close();
  });

  it('GET /api/habits returns empty list initially', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/habits',
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBe(0);
  });

  it('POST /api/habits creates a new habit', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/habits',
      payload: {
        name: 'Beber 2L de Água',
        description: 'Manter hidratação ao longo do dia',
        frequency: 'daily',
        targetCount: 2,
        unit: 'litros',
        ritual: 'anytime',
        icon: '💧',
        color: '#3B82F6',
      },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body).toHaveProperty('id');
    expect(body.name).toBe('Beber 2L de Água');
    expect(body.frequency).toBe('daily');
    expect(body.isCompletedToday).toBe(false);
    expect(body.currentStreak).toBe(0);
  });

  it('POST /api/habits/:id/check performs check-in', async () => {
    const listRes = await app.inject({
      method: 'GET',
      url: '/api/habits',
    });
    const habit = listRes.json()[0];

    const today = getTodayDateString();
    const checkRes = await app.inject({
      method: 'POST',
      url: `/api/habits/${habit.id}/check`,
      payload: {
        completedDate: today,
        count: 2,
      },
    });

    expect(checkRes.statusCode).toBe(200);
    const updated = checkRes.json();
    expect(updated.isCompletedToday).toBe(true);
    expect(updated.currentStreak).toBe(1);
    expect(updated.todayCount).toBe(2);
  });

  it('GET /api/habits/today-summary returns today summary and stats', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/habits/today-summary',
    });

    expect(res.statusCode).toBe(200);
    const summary = res.json();
    expect(summary.totalHabits).toBe(1);
    expect(summary.completedCount).toBe(1);
    expect(summary.pendingCount).toBe(0);
    expect(summary.completionPercentage).toBe(100);
  });

  it('DELETE /api/habits/:id/check undoes check-in', async () => {
    const listRes = await app.inject({
      method: 'GET',
      url: '/api/habits',
    });
    const habit = listRes.json()[0];

    const today = getTodayDateString();
    const undoRes = await app.inject({
      method: 'DELETE',
      url: `/api/habits/${habit.id}/check?completedDate=${today}`,
    });

    expect(undoRes.statusCode).toBe(200);
    const updated = undoRes.json();
    expect(updated.isCompletedToday).toBe(false);
    expect(updated.currentStreak).toBe(0);
  });

  it('PUT /api/habits/:id updates habit', async () => {
    const listRes = await app.inject({
      method: 'GET',
      url: '/api/habits',
    });
    const habit = listRes.json()[0];

    const updateRes = await app.inject({
      method: 'PUT',
      url: `/api/habits/${habit.id}`,
      payload: {
        name: 'Beber 2.5L de Água',
        ritual: 'morning',
      },
    });

    expect(updateRes.statusCode).toBe(200);
    const updated = updateRes.json();
    expect(updated.name).toBe('Beber 2.5L de Água');
    expect(updated.ritual).toBe('morning');
  });

  it('DELETE /api/habits/:id removes habit', async () => {
    const listRes = await app.inject({
      method: 'GET',
      url: '/api/habits',
    });
    const habit = listRes.json()[0];

    const delRes = await app.inject({
      method: 'DELETE',
      url: `/api/habits/${habit.id}`,
    });

    expect(delRes.statusCode).toBe(204);

    const checkRes = await app.inject({
      method: 'GET',
      url: '/api/habits',
    });
    expect(checkRes.json().length).toBe(0);
  });
});
