import { activityLogSchema } from '@health-tracker/shared';
import { and, desc, eq } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { db } from '../db/client.js';
import { activities } from '../db/schema.js';
import { toJsonSchema } from '../lib/swagger-schema.js';

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

export const activityRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/activities',
    {
      schema: {
        tags: ['activities'],
        summary: 'Listar atividades registradas',
      },
    },
    async (request) => {
      return db
        .select()
        .from(activities)
        .where(eq(activities.userId, request.userId))
        .orderBy(desc(activities.loggedAt));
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

      const [activity] = await db
        .insert(activities)
        .values({
          id: crypto.randomUUID(),
          userId: request.userId,
          title: parsed.data.title,
          category: parsed.data.category,
          impact: parsed.data.impact,
          loggedAt: parsed.data.loggedAt
            ? new Date(parsed.data.loggedAt).toISOString()
            : new Date().toISOString(),
          durationMinutes: parsed.data.durationMinutes ?? null,
          notes: parsed.data.notes ?? null,
          createdAt: new Date().toISOString(),
        })
        .returning();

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

      const [deleted] = await db
        .delete(activities)
        .where(
          and(
            eq(activities.id, parsed.data.id),
            eq(activities.userId, request.userId),
          ),
        )
        .returning({ id: activities.id });

      if (!deleted) {
        return reply.code(404).send({ error: 'Activity not found' });
      }

      return reply.code(204).send();
    },
  );
};

