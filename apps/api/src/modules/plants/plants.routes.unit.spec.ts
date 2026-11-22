import Fastify, { type FastifyInstance } from 'fastify';
import multipart from '@fastify/multipart';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { registerTenantMiddleware } from '../../middleware/tenant.js';
import { plantRoutes } from './plants.routes.js';
import * as plantsService from './plants.service.js';

vi.mock('./plants.service.js', () => ({
  listPlants: vi.fn(),
  getPlantById: vi.fn(),
  uploadPlantPhoto: vi.fn(),
  createPlant: vi.fn(),
  updatePlant: vi.fn(),
  deletePlant: vi.fn(),
  batchToggleLed: vi.fn(),
  createPlantLog: vi.fn(),
  updatePlantLog: vi.fn(),
  deletePlantLog: vi.fn(),
}));

const PLANT_UUID = '00000000-0000-4000-a000-000000000101';
const LOG_UUID = '00000000-0000-4000-a000-000000000202';

describe('Plants Routes (Unit)', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = Fastify();
    registerTenantMiddleware(app);
    await app.register(multipart);
    await app.register(plantRoutes);
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET /api/plants forwards includeArchived flag correctly', async () => {
    vi.mocked(plantsService.listPlants).mockResolvedValueOnce([]);

    const res = await app.inject({
      method: 'GET',
      url: '/api/plants?includeArchived=true',
    });

    expect(res.statusCode).toBe(200);
    expect(plantsService.listPlants).toHaveBeenCalledWith(
      '00000000-0000-0000-0000-000000000001',
      { includeArchived: true },
    );
  });

  it('GET /api/plants/:id validates UUID and handles 404 / 200', async () => {
    const badRes = await app.inject({ method: 'GET', url: '/api/plants/not-uuid' });
    expect(badRes.statusCode).toBe(400);

    vi.mocked(plantsService.getPlantById).mockResolvedValueOnce(null);
    const notFoundRes = await app.inject({ method: 'GET', url: `/api/plants/${PLANT_UUID}` });
    expect(notFoundRes.statusCode).toBe(404);

    vi.mocked(plantsService.getPlantById).mockResolvedValueOnce({ id: PLANT_UUID, logs: [] } as any);
    const okRes = await app.inject({ method: 'GET', url: `/api/plants/${PLANT_UUID}` });
    expect(okRes.statusCode).toBe(200);
  });

  it('POST /api/plants validates customPhotoperiod and creates plant', async () => {
    const invalidRes = await app.inject({
      method: 'POST',
      url: '/api/plants',
      payload: { name: 'Planta', photoperiod: 'custom' },
    });
    expect(invalidRes.statusCode).toBe(400);

    vi.mocked(plantsService.createPlant).mockResolvedValueOnce({ id: PLANT_UUID, name: 'Manjericão' } as any);
    const okRes = await app.inject({
      method: 'POST',
      url: '/api/plants',
      payload: { name: 'Manjericão', photoperiod: '18/6', environment: 'indoor' },
    });
    expect(okRes.statusCode).toBe(201);
  });

  it('PATCH /api/plants/:id validates body and returns 404 or 200', async () => {
    const emptyRes = await app.inject({
      method: 'PATCH',
      url: `/api/plants/${PLANT_UUID}`,
      payload: {},
    });
    expect(emptyRes.statusCode).toBe(400);

    vi.mocked(plantsService.updatePlant).mockResolvedValueOnce(null);
    const missingRes = await app.inject({
      method: 'PATCH',
      url: `/api/plants/${PLANT_UUID}`,
      payload: { notes: 'Atualizado' },
    });
    expect(missingRes.statusCode).toBe(404);

    vi.mocked(plantsService.updatePlant).mockResolvedValueOnce({ id: PLANT_UUID, notes: 'Atualizado' } as any);
    const okRes = await app.inject({
      method: 'PATCH',
      url: `/api/plants/${PLANT_UUID}`,
      payload: { notes: 'Atualizado' },
    });
    expect(okRes.statusCode).toBe(200);
  });

  it('DELETE /api/plants/:id returns 404 when missing and 204 when deleted', async () => {
    vi.mocked(plantsService.deletePlant).mockResolvedValueOnce(null);
    const missingRes = await app.inject({ method: 'DELETE', url: `/api/plants/${PLANT_UUID}` });
    expect(missingRes.statusCode).toBe(404);

    vi.mocked(plantsService.deletePlant).mockResolvedValueOnce({ id: PLANT_UUID });
    const okRes = await app.inject({ method: 'DELETE', url: `/api/plants/${PLANT_UUID}` });
    expect(okRes.statusCode).toBe(204);
  });

  it('POST /api/plants/upload rejects non-multipart, invalid type, and returns 201 on valid upload', async () => {
    const nonMulti = await app.inject({
      method: 'POST',
      url: '/api/plants/upload',
      payload: {},
    });
    expect(nonMulti.statusCode).toBe(400);

    const boundary = '----PlantBoundary123';
    const buildMultipart = (mime: string, filename: string) =>
      `--${boundary}\r\nContent-Disposition: form-data; name="photo"; filename="${filename}"\r\nContent-Type: ${mime}\r\n\r\nfakebytes\r\n--${boundary}--\r\n`;

    vi.mocked(plantsService.uploadPlantPhoto).mockResolvedValueOnce({ error: 'invalid_type' });
    const invalidType = await app.inject({
      method: 'POST',
      url: '/api/plants/upload',
      headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
      payload: buildMultipart('application/pdf', 'file.pdf'),
    });
    expect(invalidType.statusCode).toBe(400);

    vi.mocked(plantsService.uploadPlantPhoto).mockResolvedValueOnce({ photoUrl: '/uploads/plants/ok.jpg' });
    const okUpload = await app.inject({
      method: 'POST',
      url: '/api/plants/upload',
      headers: { 'content-type': `multipart/form-data; boundary=${boundary}` },
      payload: buildMultipart('image/jpeg', 'ok.jpg'),
    });
    expect(okUpload.statusCode).toBe(201);
    expect(okUpload.json()).toEqual({ photoUrl: '/uploads/plants/ok.jpg' });
  });

  it('POST /api/plants/led/batch invokes batchToggleLed and returns 201', async () => {
    vi.mocked(plantsService.batchToggleLed).mockResolvedValueOnce({
      action: 'led_on',
      loggedAt: '2026-11-21T07:00:00.000Z',
      updatedCount: 2,
      logs: [],
    });

    const res = await app.inject({
      method: 'POST',
      url: '/api/plants/led/batch',
      payload: { action: 'led_on' },
    });

    expect(res.statusCode).toBe(201);
    expect(res.json().updatedCount).toBe(2);
  });

  it('POST / PATCH / DELETE /api/plants/:id/logs handle 201, 200, 204 and 404', async () => {
    vi.mocked(plantsService.createPlantLog).mockResolvedValueOnce(null);
    const missingPlant = await app.inject({
      method: 'POST',
      url: `/api/plants/${PLANT_UUID}/logs`,
      payload: { eventType: 'watering', waterVolumeMl: 200 },
    });
    expect(missingPlant.statusCode).toBe(404);

    vi.mocked(plantsService.createPlantLog).mockResolvedValueOnce({ id: LOG_UUID } as any);
    const createdLog = await app.inject({
      method: 'POST',
      url: `/api/plants/${PLANT_UUID}/logs`,
      payload: { eventType: 'watering', waterVolumeMl: 200 },
    });
    expect(createdLog.statusCode).toBe(201);

    vi.mocked(plantsService.updatePlantLog).mockResolvedValueOnce({ id: LOG_UUID, notes: 'Editado' } as any);
    const patchedLog = await app.inject({
      method: 'PATCH',
      url: `/api/plants/${PLANT_UUID}/logs/${LOG_UUID}`,
      payload: { notes: 'Editado' },
    });
    expect(patchedLog.statusCode).toBe(200);

    vi.mocked(plantsService.deletePlantLog).mockResolvedValueOnce({ id: LOG_UUID } as any);
    const deletedLog = await app.inject({
      method: 'DELETE',
      url: `/api/plants/${PLANT_UUID}/logs/${LOG_UUID}`,
    });
    expect(deletedLog.statusCode).toBe(204);
  });
});
