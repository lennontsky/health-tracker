import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildServer } from './app.js';

describe('API Integration & Foreign Key Error Handling', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildServer();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('should successfully create a substance log with default provisioned user', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/substances/log',
      payload: {
        name: 'Cannabis Test',
        amount: 1,
        unit: 'xícaras',
        consumptionMethod: 'chá',
        effects: ['relaxamento'],
      },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json();
    expect(body).toHaveProperty('id');
    expect(body.name).toBe('Cannabis Test');
    expect(body.userId).toBe('00000000-0000-0000-0000-000000000001');
  });

  it('should return 404 Not Found when creating a medication log with a non-existent medicationId', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/medications/log',
      payload: {
        medicationId: '00000000-0000-0000-0000-000000000099',
      },
    });

    expect(response.statusCode).toBe(404);
    const body = response.json();
    expect(body.error).toBe('Medication not found');
  });

  it('should return 400 Bad Request for invalid UUID format in medication log', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/medications/log',
      payload: {
        medicationId: 'not-a-valid-uuid',
      },
    });

    expect(response.statusCode).toBe(400);
    const body = response.json();
    expect(body.error).toBe('Bad Request');
    expect(body.message).toContain('must match format "uuid"');
  });

  it('should return 200 OK for GET /api/integrations/humantrack', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/integrations/humantrack',
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body).toHaveProperty('enabled');
    expect(body).toHaveProperty('formToken');
  });
});
