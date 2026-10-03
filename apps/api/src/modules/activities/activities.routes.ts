import { activityLogSchema } from '@health-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import { listActivities, createActivity, deleteActivity } from './activities.service.js';

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const listQuerySchema = z.object({
  subjectId: z.string().optional(),
});

export const activityRoutes: FastifyPluginAsync = async (app) => {
  app.get<{ Querystring: { subjectId?: string } }>(
    '/api/activities',
    {
      schema: {
        tags: ['activities'],
        summary: 'Listar atividades registradas',
        querystring: toJsonSchema(listQuerySchema),
      },
    },
    async (request) => {
      const { subjectId } = request.query;
      return listActivities(request.userId, subjectId);
    },
  );

  app.post(
    '/api/activities',
    {
      schema: {
        tags: ['activities'],
        summary: 'Registrar nova atividade',
        body: toJsonSchema(activityLogSchema),
      },
    },
    async (request, reply) => {
      const parsed = activityLogSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid activity data',
          details: parsed.error.flatten(),
        });
      }

      const activity = await createActivity(request.userId, parsed.data);

      return reply.code(201).send(activity);
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/activities/:id',
    {
      schema: {
        tags: ['activities'],
        summary: 'Remover atividade',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const parsed = idParamsSchema.safeParse(request.params);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid activity id',
          details: parsed.error.flatten(),
        });
      }

      const deleted = await deleteActivity(request.userId, parsed.data.id);

      if (!deleted) {
        return reply.code(404).send({ error: 'Activity not found' });
      }

      return reply.code(204).send();
    },
  );
};

