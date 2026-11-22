import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildServer } from '../../app.js';
import { isDatabaseReachable } from '../../test/db-helper.js';

const dbAvailable = await isDatabaseReachable();
import { db } from '../../db/client.js';
import { userPreferences } from '../../db/schema.js';
import { eq } from 'drizzle-orm';
import { DEFAULT_HOME_WIDGETS, DEFAULT_USER_ID, HomeWidgetConfig } from '@health-tracker/shared';
import { normalizeHomeWidgets } from './user-preferences.service.js';

describe('normalizeHomeWidgets helper', () => {
  it('returns default widgets when input is empty or null', () => {
    expect(normalizeHomeWidgets(null)).toEqual(DEFAULT_HOME_WIDGETS);
    expect(normalizeHomeWidgets([])).toEqual(DEFAULT_HOME_WIDGETS);
  });

  it('preserves saved order and visible status', () => {
    const custom: HomeWidgetConfig[] = [
      { id: 'timeline', visible: true, order: 0 },
      { id: 'medications', visible: false, order: 1 },
    ];
    const normalized = normalizeHomeWidgets(custom);
    expect(normalized[0].id).toBe('timeline');
    expect(normalized[0].visible).toBe(true);
    expect(normalized[0].order).toBe(0);
    expect(normalized[0].column).toBe('main');

    expect(normalized[1].id).toBe('medications');
    expect(normalized[1].visible).toBe(false);
    expect(normalized[1].order).toBe(1);
    expect(normalized[1].column).toBe('main');

    // Missing widgets should be appended automatically
    expect(normalized.length).toBe(DEFAULT_HOME_WIDGETS.length);
  });

  it('applies semantic default columns for legacy items and preserves custom column placement', () => {
    const legacyAndCustom: HomeWidgetConfig[] = [
      { id: 'dailyOverview', visible: true, order: 0 },
      { id: 'lists', visible: true, order: 1, column: 'main' },
      { id: 'medications', visible: true, order: 2, column: 'sidebar' },
      { id: 'physicalActivity', visible: true, order: 3, column: 'full' },
      { id: 'shortcuts', visible: true, order: 4 },
    ];

    const normalized = normalizeHomeWidgets(legacyAndCustom);
    expect(normalized[0]).toMatchObject({ id: 'dailyOverview', column: 'full' });
    expect(normalized[1]).toMatchObject({ id: 'lists', column: 'main' });
    expect(normalized[2]).toMatchObject({ id: 'medications', column: 'sidebar' });
    expect(normalized[3]).toMatchObject({ id: 'physicalActivity', column: 'full' });
    expect(normalized[4]).toMatchObject({ id: 'shortcuts', column: 'sidebar' });
  });
});

describe.runIf(dbAvailable)('User Preferences Routes', () => {
  let app: FastifyInstance;
  const testSubjectId = '00000000-0000-0000-0000-000000000099';

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();
    await db.delete(userPreferences).where(eq(userPreferences.userId, DEFAULT_USER_ID));
  });

  afterAll(async () => {
    await db.delete(userPreferences).where(eq(userPreferences.userId, DEFAULT_USER_ID));
    if (app) await app.close();
  });

  it('GET /api/users/preferences/home returns default widgets initially', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/api/users/preferences/home',
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.widgets).toBeDefined();
    expect(body.widgets.length).toBe(DEFAULT_HOME_WIDGETS.length);
    expect(body.widgets[0].id).toBe(DEFAULT_HOME_WIDGETS[0].id);
  });

  it('PUT /api/users/preferences/home saves and returns customized preferences', async () => {
    const customWidgets: HomeWidgetConfig[] = [
      { id: 'habits', visible: true, order: 0 },
      { id: 'medications', visible: false, order: 1 },
      { id: 'dailyOverview', visible: true, order: 2 },
    ];

    const putRes = await app.inject({
      method: 'PUT',
      url: '/api/users/preferences/home',
      payload: {
        widgets: customWidgets,
      },
    });

    expect(putRes.statusCode).toBe(200);
    const putBody = putRes.json();
    expect(putBody.widgets[0].id).toBe('habits');
    expect(putBody.widgets[0].visible).toBe(true);
    expect(putBody.widgets[1].id).toBe('medications');
    expect(putBody.widgets[1].visible).toBe(false);
    // Missing widgets should be merged at the end
    expect(putBody.widgets.length).toBe(DEFAULT_HOME_WIDGETS.length);

    // Verify GET returns the saved preferences
    const getRes = await app.inject({
      method: 'GET',
      url: '/api/users/preferences/home',
    });

    expect(getRes.statusCode).toBe(200);
    const getBody = getRes.json();
    expect(getBody.widgets[0].id).toBe('habits');
    expect(getBody.widgets[1].id).toBe('medications');
    expect(getBody.widgets[1].visible).toBe(false);
  });

  it('persists preferences separately for different subjectId', async () => {
    const subjectWidgets: HomeWidgetConfig[] = [
      { id: 'physicalActivity', visible: true, order: 0 },
      { id: 'lists', visible: true, order: 1 },
    ];

    const putRes = await app.inject({
      method: 'PUT',
      url: '/api/users/preferences/home',
      payload: {
        widgets: subjectWidgets,
        subjectId: testSubjectId,
      },
    });

    expect(putRes.statusCode).toBe(200);
    const putBody = putRes.json();
    expect(putBody.widgets[0].id).toBe('physicalActivity');

    // Default user preferences should remain untouched
    const defaultRes = await app.inject({
      method: 'GET',
      url: '/api/users/preferences/home',
    });
    expect(defaultRes.json().widgets[0].id).toBe('habits');

    // Subject preferences should return the custom subject preferences
    const subjectRes = await app.inject({
      method: 'GET',
      url: `/api/users/preferences/home?subjectId=${testSubjectId}`,
    });
    expect(subjectRes.statusCode).toBe(200);
    expect(subjectRes.json().widgets[0].id).toBe('physicalActivity');
  });

  it('rejects invalid payload with 400', async () => {
    const res = await app.inject({
      method: 'PUT',
      url: '/api/users/preferences/home',
      payload: {
        widgets: 'invalid-widgets-data',
      },
    });

    expect(res.statusCode).toBe(400);
  });
});
