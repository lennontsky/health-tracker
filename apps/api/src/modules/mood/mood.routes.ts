import { moodLogSchema } from '@health-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import * as moodService from './mood.service.js';

const moodParamsSchema = z.object({
  id: z.string().uuid(),
});

const moodLogUpdateSchema = moodLogSchema
  .partial()
  .refine((values) => Object.keys(values).length > 0, {
    message: 'At least one mood log field must be provided',
  });

const listQuerySchema = z.object({
  subjectId: z.string().optional(),
});

export const moodRoutes: FastifyPluginAsync = async (app) => {
  app.get<{ Querystring: { subjectId?: string } }>(
    '/api/mood',
    {
      schema: {
        tags: ['mood'],
        summary: 'Listar registros de humor',
        querystring: toJsonSchema(listQuerySchema),
      },
    },
    async (request) => {
      const { subjectId } = request.query;
      return moodService.listMoodLogs(request.userId, subjectId);
    },
  );

  app.post(
    '/api/mood',
    {
      schema: {
        tags: ['mood'],
        summary: 'Registrar humor',
        body: toJsonSchema(moodLogSchema),
      },
    },
    async (request, reply) => {
      const parsed = moodLogSchema.safeParse(request.body);

      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid mood log',
          details: parsed.error.flatten(),
        });
      }

      const moodLog = await moodService.createMoodLog(request.userId, parsed.data);
      return reply.code(201).send(moodLog);
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/mood/:id',
    {
      schema: {
        tags: ['mood'],
        summary: 'Atualizar registro de humor',
        params: toJsonSchema(moodParamsSchema),
        body: toJsonSchema(moodLogUpdateSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = moodParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid mood log id',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = moodLogUpdateSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid mood log update',
          details: parsedBody.error.flatten(),
        });
      }

      const updated = await moodService.updateMoodLog(
        parsedParams.data.id,
        request.userId,
        parsedBody.data
      );

      if (!updated) {
        return reply.code(404).send({ error: 'Mood log not found' });
      }

      return reply.send(updated);
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/mood/:id',
    {
      schema: {
        tags: ['mood'],
        summary: 'Remover registro de humor',
        params: toJsonSchema(moodParamsSchema),
      },
    },
    async (request, reply) => {
      const parsed = moodParamsSchema.safeParse(request.params);

      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid mood log id',
          details: parsed.error.flatten(),
        });
      }

      const deleted = await moodService.deleteMoodLog(parsed.data.id, request.userId);

      if (!deleted) {
        return reply.code(404).send({ error: 'Mood log not found' });
      }

      return reply.code(204).send();
    },
  );
};
