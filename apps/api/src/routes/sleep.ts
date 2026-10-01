import { sleepLogSchema } from '@health-tracker/shared';
import { and, desc, eq } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { db } from '../db/client.js';
import { sleepLogs } from '../db/schema.js';
import { toJsonSchema } from '../lib/swagger-schema.js';

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const sleepLogUpdateSchema = z
  .object({
    startTime: z.string().datetime(),
    endTime: z.string().datetime(),
    quality: z.number().int().min(1).max(5),
    notes: z.string().optional(),
  })
  .partial()
  .refine((values) => Object.keys(values).length > 0, {
    message: 'At least one sleep log field must be provided',
  });

export const sleepRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/sleep',
    { schema: { tags: ['sleep'], summary: 'Listar episódios de sono' } },
    async (request) => {
      return db
        .select()
        .from(sleepLogs)
        .where(eq(sleepLogs.userId, request.userId))
        .orderBy(desc(sleepLogs.startTime));
    },
  );

  app.post(
    '/api/sleep',
    {
      schema: {
        tags: ['sleep'],
        summary: 'Registrar episódio de sono',
        body: toJsonSchema(sleepLogSchema),
      },
    },
    async (request, reply) => {
      const parsed = sleepLogSchema.safeParse(request.body);

      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid sleep log',
          details: parsed.error.flatten(),
        });
      }

      const [sleepLog] = await db
        .insert(sleepLogs)
        .values({
          id: crypto.randomUUID(),
          userId: request.userId,
          startTime: new Date(parsed.data.startTime).toISOString(),
          endTime: new Date(parsed.data.endTime).toISOString(),
          quality: parsed.data.quality,
          notes: parsed.data.notes ?? null,
        })
        .returning();

      return reply.code(201).send(sleepLog);
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/sleep/:id',
    {
      schema: {
        tags: ['sleep'],
        summary: 'Atualizar episódio de sono',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(sleepLogUpdateSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid sleep log id',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = sleepLogUpdateSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid sleep log update',
          details: parsedBody.error.flatten(),
        });
      }

      const [current] = await db
        .select()
        .from(sleepLogs)
        .where(
          and(
            eq(sleepLogs.id, parsedParams.data.id),
            eq(sleepLogs.userId, request.userId),
          ),
        )
        .limit(1);

      if (!current) {
        return reply.code(404).send({ error: 'Sleep log not found' });
      }

      const nextStartTime = parsedBody.data.startTime
        ? new Date(parsedBody.data.startTime).toISOString()
        : current.startTime;
      const nextEndTime = parsedBody.data.endTime
        ? new Date(parsedBody.data.endTime).toISOString()
        : current.endTime;

      if (new Date(nextEndTime) <= new Date(nextStartTime)) {
        return reply.code(400).send({
          error: 'Invalid sleep log update',
          details: { message: 'endTime must be after startTime' },
        });
      }

      const [sleepLog] = await db
        .update(sleepLogs)
        .set({
          startTime: nextStartTime,
          endTime: nextEndTime,
          quality: parsedBody.data.quality,
          notes: parsedBody.data.notes,
        })
        .where(
          and(
            eq(sleepLogs.id, parsedParams.data.id),
            eq(sleepLogs.userId, request.userId),
          ),
        )
        .returning();

      return reply.send(sleepLog);
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/sleep/:id',
    {
      schema: {
        tags: ['sleep'],
        summary: 'Remover episódio de sono',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const parsed = idParamsSchema.safeParse(request.params);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid sleep log id',
          details: parsed.error.flatten(),
        });
      }

      const [deleted] = await db
        .delete(sleepLogs)
        .where(
          and(
            eq(sleepLogs.id, parsed.data.id),
            eq(sleepLogs.userId, request.userId),
          ),
        )
        .returning({ id: sleepLogs.id });

      if (!deleted) {
        return reply.code(404).send({ error: 'Sleep log not found' });
      }

      return reply.code(204).send();
    },
  );
};
