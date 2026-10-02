import { randomUUID } from 'crypto';
import { and, desc, eq } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { db } from '../db/client.js';
import { substanceLogs } from '../db/schema.js';
import { toJsonSchema } from '../lib/swagger-schema.js';
import { substanceLogSchema, type SubstanceLog } from '@health-tracker/shared';

const idParamSchema = z.object({ id: z.string().uuid() });

export const substanceRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/substances/log',
    {
      schema: {
        tags: ['substances'],
        summary: 'Listar registros de substâncias',
      },
    },
    async (request, reply): Promise<SubstanceLog[]> => {
      const logs = await db
        .select()
        .from(substanceLogs)
        .where(eq(substanceLogs.userId, request.userId))
        .orderBy(desc(substanceLogs.loggedAt));
      return logs;
    },
  );

  app.post(
    '/api/substances/log',
    {
      schema: {
        tags: ['substances'],
        summary: 'Criar um registro de substância',
        body: toJsonSchema(substanceLogSchema),
      },
    },
    async (request, reply): Promise<SubstanceLog> => {
      const parsedBody = substanceLogSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid substance log data',
          details: parsedBody.error.flatten(),
        });
      }

      const id = randomUUID();
      const now = new Date().toISOString();

      await db.insert(substanceLogs).values({
        id,
        userId: request.userId,
        name: parsedBody.data.name,
        amount: parsedBody.data.amount,
        unit: parsedBody.data.unit,
        consumptionMethod: parsedBody.data.consumptionMethod ?? null,
        effects: parsedBody.data.effects,
        loggedAt: parsedBody.data.loggedAt ?? now,
        notes: parsedBody.data.notes ?? null,
        createdAt: now,
      });

      const [newLog] = await db
        .select()
        .from(substanceLogs)
        .where(eq(substanceLogs.id, id));

      return reply.code(201).send(newLog);
    },
  );

  app.patch(
    '/api/substances/log/:id',
    {
      schema: {
        tags: ['substances'],
        summary: 'Atualizar um registro de substância',
        params: toJsonSchema(idParamSchema),
        body: toJsonSchema(substanceLogSchema.partial()),
      },
    },
    async (request, reply): Promise<SubstanceLog> => {
      const { id } = idParamSchema.parse(request.params);
      const parsedBody = substanceLogSchema.partial().safeParse(request.body);

      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid substance log data',
          details: parsedBody.error.flatten(),
        });
      }

      const updates: Record<string, any> = {};
      if (parsedBody.data.name !== undefined) updates.name = parsedBody.data.name;
      if (parsedBody.data.amount !== undefined) updates.amount = parsedBody.data.amount;
      if (parsedBody.data.unit !== undefined) updates.unit = parsedBody.data.unit;
      if (parsedBody.data.consumptionMethod !== undefined) updates.consumptionMethod = parsedBody.data.consumptionMethod;
      if (parsedBody.data.effects !== undefined) updates.effects = parsedBody.data.effects;
      if (parsedBody.data.loggedAt !== undefined) updates.loggedAt = parsedBody.data.loggedAt;
      if (parsedBody.data.notes !== undefined) updates.notes = parsedBody.data.notes;

      const result = await db
        .update(substanceLogs)
        .set(updates)
        .where(and(eq(substanceLogs.id, id), eq(substanceLogs.userId, request.userId)));

      if (result.changes === 0) {
        return reply.code(404).send({ error: 'Log not found' });
      }

      const [updatedLog] = await db
        .select()
        .from(substanceLogs)
        .where(eq(substanceLogs.id, id));

      return updatedLog;
    },
  );

  app.delete(
    '/api/substances/log/:id',
    {
      schema: {
        tags: ['substances'],
        summary: 'Deletar um registro de substância',
        params: toJsonSchema(idParamSchema),
      },
    },
    async (request, reply): Promise<{ success: boolean }> => {
      const { id } = idParamSchema.parse(request.params);
      
      const result = await db
        .delete(substanceLogs)
        .where(and(eq(substanceLogs.id, id), eq(substanceLogs.userId, request.userId)));

      if (result.changes === 0) {
        return reply.code(404).send({ error: 'Log not found' });
      }

      return { success: true };
    },
  );
};
