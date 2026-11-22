import {
  basePlantInputSchema,
  basePlantLogInputSchema,
  basePlantLogUpdateSchema,
  basePlantUpdateSchema,
  batchLedSchema,
  createPlantLogSchema,
  createPlantSchema,
  updatePlantLogSchema,
  updatePlantSchema,
} from '@health-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import * as plantsService from './plants.service.js';

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const logParamsSchema = z.object({
  id: z.string().uuid(),
  logId: z.string().uuid(),
});

const listPlantsQuerySchema = z.object({
  includeArchived: z.union([z.boolean(), z.enum(['true', 'false'])]).optional(),
});

export const plantRoutes: FastifyPluginAsync = async (app) => {
  app.get<{ Querystring: { includeArchived?: boolean | string } }>(
    '/api/plants',
    {
      schema: {
        tags: ['plants'],
        summary: 'Listar plantas da família com indicadores resumidos',
        querystring: toJsonSchema(listPlantsQuerySchema),
      },
    },
    async (request, reply) => {
      const parsed = listPlantsQuerySchema.safeParse(request.query);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid plants query',
          details: parsed.error.flatten(),
        });
      }

      const rawInclude = parsed.data.includeArchived;
      const includeArchived = rawInclude === true || rawInclude === 'true';

      return plantsService.listPlants(request.userId, { includeArchived });
    },
  );

  app.get<{ Params: { id: string } }>(
    '/api/plants/:id',
    {
      schema: {
        tags: ['plants'],
        summary: 'Obter ficha completa da planta e histórico de cuidados',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid plant id',
          details: parsedParams.error.flatten(),
        });
      }

      const plant = await plantsService.getPlantById(
        request.userId,
        parsedParams.data.id,
      );

      if (!plant) {
        return reply.code(404).send({ error: 'Plant not found' });
      }

      return reply.send(plant);
    },
  );

  app.post(
    '/api/plants/upload',
    {
      schema: {
        tags: ['plants'],
        summary: 'Upload local de foto da planta ou evolução',
        consumes: ['multipart/form-data'],
      },
    },
    async (request, reply) => {
      if (!request.isMultipart()) {
        return reply.code(400).send({
          error: 'Request must be multipart/form-data',
        });
      }

      let photoData: plantsService.PlantPhotoData | null = null;
      for await (const part of request.parts()) {
        if (part.type === 'file') {
          const buffer = await part.toBuffer();
          photoData = {
            buffer,
            filename: part.filename,
            mimetype: part.mimetype,
          };
          break;
        }
      }

      if (!photoData) {
        return reply.code(400).send({
          error: 'Nenhum arquivo de imagem enviado',
        });
      }

      const result = await plantsService.uploadPlantPhoto(photoData);
      if ('error' in result && result.error === 'invalid_type') {
        return reply.code(400).send({
          error: 'Tipo de imagem inválido. Formatos suportados: JPEG, PNG, WEBP, GIF',
        });
      }

      return reply.code(201).send(result);
    },
  );

  app.post(
    '/api/plants/led/batch',
    {
      schema: {
        tags: ['plants'],
        summary: 'Ligar ou desligar LED em lote para plantas ativas Indoor',
        body: toJsonSchema(batchLedSchema),
      },
    },
    async (request, reply) => {
      const parsed = batchLedSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid batch LED payload',
          details: parsed.error.flatten(),
        });
      }

      const result = await plantsService.batchToggleLed(
        request.userId,
        parsed.data,
      );
      return reply.code(201).send(result);
    },
  );

  app.post(
    '/api/plants',
    {
      schema: {
        tags: ['plants'],
        summary: 'Cadastrar nova planta',
        body: toJsonSchema(basePlantInputSchema),
      },
    },
    async (request, reply) => {
      const parsed = createPlantSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid plant payload',
          details: parsed.error.flatten(),
        });
      }

      const created = await plantsService.createPlant(
        request.userId,
        parsed.data,
      );
      return reply.code(201).send(created);
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/plants/:id',
    {
      schema: {
        tags: ['plants'],
        summary: 'Atualizar dados, fase ou aprendizados da planta',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(basePlantUpdateSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid plant id',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = updatePlantSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid plant update payload',
          details: parsedBody.error.flatten(),
        });
      }

      const updated = await plantsService.updatePlant(
        request.userId,
        parsedParams.data.id,
        parsedBody.data,
      );

      if (!updated) {
        return reply.code(404).send({ error: 'Plant not found' });
      }

      return reply.send(updated);
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/plants/:id',
    {
      schema: {
        tags: ['plants'],
        summary: 'Remover planta e limpar fotos associadas',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid plant id',
          details: parsedParams.error.flatten(),
        });
      }

      const deleted = await plantsService.deletePlant(
        request.userId,
        parsedParams.data.id,
      );

      if (!deleted) {
        return reply.code(404).send({ error: 'Plant not found' });
      }

      return reply.code(204).send();
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/plants/:id/logs',
    {
      schema: {
        tags: ['plants'],
        summary: 'Registrar cuidado ou evolução fotográfica da planta',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(basePlantLogInputSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid plant id',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = createPlantLogSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid plant log payload',
          details: parsedBody.error.flatten(),
        });
      }

      const created = await plantsService.createPlantLog(
        request.userId,
        parsedParams.data.id,
        parsedBody.data,
      );

      if (!created) {
        return reply.code(404).send({ error: 'Plant not found' });
      }

      return reply.code(201).send(created);
    },
  );

  app.patch<{ Params: { id: string; logId: string } }>(
    '/api/plants/:id/logs/:logId',
    {
      schema: {
        tags: ['plants'],
        summary: 'Atualizar registro de cuidado da planta',
        params: toJsonSchema(logParamsSchema),
        body: toJsonSchema(basePlantLogUpdateSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = logParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid parameters',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = updatePlantLogSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid plant log update payload',
          details: parsedBody.error.flatten(),
        });
      }

      const updated = await plantsService.updatePlantLog(
        request.userId,
        parsedParams.data.id,
        parsedParams.data.logId,
        parsedBody.data,
      );

      if (!updated) {
        return reply.code(404).send({ error: 'Plant log not found' });
      }

      return reply.send(updated);
    },
  );

  app.delete<{ Params: { id: string; logId: string } }>(
    '/api/plants/:id/logs/:logId',
    {
      schema: {
        tags: ['plants'],
        summary: 'Excluir registro de cuidado da planta',
        params: toJsonSchema(logParamsSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = logParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid parameters',
          details: parsedParams.error.flatten(),
        });
      }

      const deleted = await plantsService.deletePlantLog(
        request.userId,
        parsedParams.data.id,
        parsedParams.data.logId,
      );

      if (!deleted) {
        return reply.code(404).send({ error: 'Plant log not found' });
      }

      return reply.code(204).send();
    },
  );
};
