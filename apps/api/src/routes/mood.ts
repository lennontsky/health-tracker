import { moodLogSchema } from '@health-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/client.js';
import { moodLogs } from '../db/schema.js';
import { toJsonSchema } from '../lib/swagger-schema.js';

const moodParamsSchema = z.object({
  id: z.string().uuid(),
});

const moodLogUpdateSchema = moodLogSchema
  .partial()
  .refine((values) => Object.keys(values).length > 0, {
    message: 'At least one mood log field must be provided',
  });

export const moodRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/mood',
    { schema: { tags: ['mood'], summary: 'Listar registros de humor' } },
    async (request) => {
      return db
        .select()
        .from(moodLogs)
        .where(eq(moodLogs.userId, request.userId))
        .orderBy(desc(moodLogs.loggedAt));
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

      const loggedAt = parsed.data.loggedAt
        ? new Date(parsed.data.loggedAt).toISOString()
        : new Date().toISOString();

      const [moodLog] = await db
        .insert(moodLogs)
        .values({
          id: crypto.randomUUID(),
          userId: request.userId,
          score: parsed.data.score,
          label: parsed.data.label ?? null,
          tags: parsed.data.tags,
          notes: parsed.data.notes ?? null,
          loggedAt,
        })
        .returning();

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

      const [updated] = await db
        .update(moodLogs)
        .set({
          score: parsedBody.data.score,
          label: parsedBody.data.label,
          tags: parsedBody.data.tags,
          notes: parsedBody.data.notes,
          loggedAt: parsedBody.data.loggedAt
            ? new Date(parsedBody.data.loggedAt).toISOString()
            : undefined,
        })
        .where(
          and(
            eq(moodLogs.id, parsedParams.data.id),
            eq(moodLogs.userId, request.userId),
          ),
        )
        .returning();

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

      const [deleted] = await db
        .delete(moodLogs)
        .where(
          and(
            eq(moodLogs.id, parsed.data.id),
            eq(moodLogs.userId, request.userId),
          ),
        )
        .returning({ id: moodLogs.id });

      if (!deleted) {
        return reply.code(404).send({ error: 'Mood log not found' });
      }

      return reply.code(204).send();
    },
  );
};
