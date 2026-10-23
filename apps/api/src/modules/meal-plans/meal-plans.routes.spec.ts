import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { eq } from 'drizzle-orm';
import { DEFAULT_USER_ID } from '@health-tracker/shared';
import { buildServer } from '../../app.js';
import { isDatabaseReachable } from '../../test/db-helper.js';

const dbAvailable = await isDatabaseReachable();
import { db } from '../../db/client.js';
import { mealPlans, meals } from '../../db/schema.js';

describe.runIf(dbAvailable)('Meal Plans Module Routes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();
    await db.delete(mealPlans).where(eq(mealPlans.userId, DEFAULT_USER_ID));
    await db.delete(meals).where(eq(meals.userId, DEFAULT_USER_ID));
  });

  afterAll(async () => {
    await db.delete(mealPlans).where(eq(mealPlans.userId, DEFAULT_USER_ID));
    await db.delete(meals).where(eq(meals.userId, DEFAULT_USER_ID));
    if (app) await app.close();
  });

  it('GET /api/meal-plans returns empty list initially', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/meal-plans?startDate=2026-10-19&endDate=2026-10-25',
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBe(0);
  });

  it('POST /api/meal-plans creates a planned meal', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/meal-plans',
      payload: {
        date: '2026-10-19',
        slot: 'lunch',
        title: 'Frango com Legumes',
        notes: 'Preparar no domingo à noite',
      },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body).toHaveProperty('id');
    expect(body.date).toBe('2026-10-19');
    expect(body.slot).toBe('lunch');
    expect(body.title).toBe('Frango com Legumes');
    expect(body.notes).toBe('Preparar no domingo à noite');
    expect(body.isConsumed).toBe(false);
  });

  it('POST /api/meal-plans upserts on same date and slot', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/meal-plans',
      payload: {
        date: '2026-10-19',
        slot: 'lunch',
        title: 'Frango com Purê de Batatas',
        notes: 'Atualizado o acompanhamento',
      },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.title).toBe('Frango com Purê de Batatas');
    expect(body.notes).toBe('Atualizado o acompanhamento');

    // Should still have only 1 item in the range
    const listRes = await app.inject({
      method: 'GET',
      url: '/api/meal-plans?startDate=2026-10-19&endDate=2026-10-25',
    });
    expect(listRes.json()).toHaveLength(1);
  });

  it('PUT /api/meal-plans/:id updates an existing plan', async () => {
    const listRes = await app.inject({
      method: 'GET',
      url: '/api/meal-plans?startDate=2026-10-19&endDate=2026-10-25',
    });
    const planId = listRes.json()[0].id;

    const res = await app.inject({
      method: 'PUT',
      url: `/api/meal-plans/${planId}`,
      payload: {
        title: 'Peito de Frango com Salada Verde',
      },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().title).toBe('Peito de Frango com Salada Verde');
  });

  it('POST /api/meal-plans/copy-week clones plans to target week', async () => {
    // Add another plan in source week
    await app.inject({
      method: 'POST',
      url: '/api/meal-plans',
      payload: {
        date: '2026-10-20',
        slot: 'dinner',
        title: 'Sopa de Abóbora',
      },
    });

    const copyRes = await app.inject({
      method: 'POST',
      url: '/api/meal-plans/copy-week',
      payload: {
        sourceStartDate: '2026-10-19',
        targetStartDate: '2026-10-26',
        overwrite: true,
      },
    });

    expect(copyRes.statusCode).toBe(200);
    expect(copyRes.json().copiedCount).toBe(2);

    // Target week should have the cloned items
    const targetRes = await app.inject({
      method: 'GET',
      url: '/api/meal-plans?startDate=2026-10-26&endDate=2026-11-01',
    });
    const items = targetRes.json();
    expect(items).toHaveLength(2);
    expect(items.some((i: any) => i.date === '2026-10-26' && i.slot === 'lunch')).toBe(true);
    expect(items.some((i: any) => i.date === '2026-10-27' && i.slot === 'dinner')).toBe(true);
  });

  it('POST /api/meal-plans/:id/consume converts plan to actual meal', async () => {
    const listRes = await app.inject({
      method: 'GET',
      url: '/api/meal-plans?startDate=2026-10-19&endDate=2026-10-25',
    });
    const planId = listRes.json()[0].id;

    const res = await app.inject({
      method: 'POST',
      url: `/api/meal-plans/${planId}/consume`,
      payload: {
        notes: 'Comi tudo',
      },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body).toHaveProperty('meal');
    expect(body).toHaveProperty('plan');
    expect(body.meal.category).toBe('lunch');
    expect(body.meal.description).toBe('Peito de Frango com Salada Verde');
    expect(body.plan.isConsumed).toBe(true);

    // Verify in GET
    const getRes = await app.inject({
      method: 'GET',
      url: `/api/meal-plans/${planId}`,
    });
    expect(getRes.json().isConsumed).toBe(true);
    expect(getRes.json().mealId).toBe(body.meal.id);
  });

  it('DELETE /api/meal-plans/:id removes the planned meal', async () => {
    const listRes = await app.inject({
      method: 'GET',
      url: '/api/meal-plans?startDate=2026-10-19&endDate=2026-10-25',
    });
    const planId = listRes.json()[0].id;

    const delRes = await app.inject({
      method: 'DELETE',
      url: `/api/meal-plans/${planId}`,
    });
    expect(delRes.statusCode).toBe(204);

    const getRes = await app.inject({
      method: 'GET',
      url: `/api/meal-plans/${planId}`,
    });
    expect(getRes.statusCode).toBe(404);
  });
});
