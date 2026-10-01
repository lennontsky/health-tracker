import {
  medicationLogSchema,
  medicationSchema,
} from '@health-tracker/shared';
import { and, desc, eq } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { db } from '../db/client.js';
import { medicationLogs, medications } from '../db/schema.js';
import { toJsonSchema } from '../lib/swagger-schema.js';

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const medicationUpdateSchema = medicationSchema
  .partial()
  .refine((values) => Object.keys(values).length > 0, {
    message: 'At least one medication field must be provided',
  });

const medicationLogUpdateSchema = medicationLogSchema
  .partial()
  .refine((values) => Object.keys(values).length > 0, {
    message: 'At least one medication log field must be provided',
  });

export const medicationRoutes: FastifyPluginAsync = async (app) => {
  app.get('/api/medications', { schema: { tags: ['medications'], summary: 'Listar medicamentos' } }, async (request) => {
    return db
      .select()
      .from(medications)
      .where(eq(medications.userId, request.userId))
      .orderBy(desc(medications.createdAt));
  });

  app.post(
    '/api/medications',
    {
      schema: {
        tags: ['medications'],
        summary: 'Cadastrar medicamento',
        body: toJsonSchema(medicationSchema),
      },
    },
    async (request, reply) => {
    const parsed = medicationSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.code(400).send({
        error: 'Invalid medication',
        details: parsed.error.flatten(),
      });
    }

    const [medication] = await db
      .insert(medications)
      .values({
        id: crypto.randomUUID(),
        userId: request.userId,
        ...parsed.data,
        createdAt: new Date().toISOString(),
      })
      .returning();

    return reply.code(201).send(medication);
  });

  app.patch<{ Params: { id: string } }>(
    '/api/medications/:id',
    {
      schema: {
        tags: ['medications'],
        summary: 'Atualizar medicamento',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(medicationUpdateSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid medication id',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = medicationUpdateSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid medication update',
          details: parsedBody.error.flatten(),
        });
      }

      const [medication] = await db
        .update(medications)
        .set(parsedBody.data)
        .where(
          and(
            eq(medications.id, parsedParams.data.id),
            eq(medications.userId, request.userId),
          ),
        )
        .returning();

      if (!medication) {
        return reply.code(404).send({ error: 'Medication not found' });
      }

      return reply.send(medication);
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/medications/:id',
    {
      schema: {
        tags: ['medications'],
        summary: 'Remover medicamento',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const parsed = idParamsSchema.safeParse(request.params);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid medication id',
          details: parsed.error.flatten(),
        });
      }

      const [deleted] = await db
        .delete(medications)
        .where(
          and(
            eq(medications.id, parsed.data.id),
            eq(medications.userId, request.userId),
          ),
        )
        .returning({ id: medications.id });

      if (!deleted) {
        return reply.code(404).send({ error: 'Medication not found' });
      }

      return reply.code(204).send();
    },
  );

  app.get(
    '/api/medications/log',
    { schema: { tags: ['medications'], summary: 'Listar tomadas de medicamentos' } },
    async (request) => {
      return db
        .select()
        .from(medicationLogs)
        .where(eq(medicationLogs.userId, request.userId))
        .orderBy(desc(medicationLogs.takenAt));
    },
  );

  app.post(
    '/api/medications/log',
    {
      schema: {
        tags: ['medications'],
        summary: 'Registrar tomada de medicamento',
        body: toJsonSchema(medicationLogSchema),
      },
    },
    async (request, reply) => {
    const parsed = medicationLogSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: 'Invalid medication log',
        details: parsed.error.flatten(),
      });
    }

    const [medication] = await db
      .select({ id: medications.id })
      .from(medications)
      .where(
        and(
          eq(medications.id, parsed.data.medicationId),
          eq(medications.userId, request.userId),
        ),
      )
      .limit(1);

    if (!medication) {
      return reply.code(404).send({ error: 'Medication not found' });
    }

    const [log] = await db
      .insert(medicationLogs)
      .values({
        id: crypto.randomUUID(),
        userId: request.userId,
        medicationId: medication.id,
        takenAt: parsed.data.takenAt
          ? new Date(parsed.data.takenAt).toISOString()
          : new Date().toISOString(),
        notes: parsed.data.notes ?? null,
      })
      .returning();

    return reply.code(201).send(log);
  });

  app.patch<{ Params: { id: string } }>(
    '/api/medications/log/:id',
    {
      schema: {
        tags: ['medications'],
        summary: 'Atualizar tomada de medicamento',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(medicationLogUpdateSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid medication log id',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = medicationLogUpdateSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid medication log update',
          details: parsedBody.error.flatten(),
        });
      }

      if (parsedBody.data.medicationId) {
        const [medication] = await db
          .select({ id: medications.id })
          .from(medications)
          .where(
            and(
              eq(medications.id, parsedBody.data.medicationId),
              eq(medications.userId, request.userId),
            ),
          )
          .limit(1);

        if (!medication) {
          return reply.code(404).send({ error: 'Medication not found' });
        }
      }

      const [log] = await db
        .update(medicationLogs)
        .set({
          ...parsedBody.data,
          takenAt: parsedBody.data.takenAt
            ? new Date(parsedBody.data.takenAt).toISOString()
            : undefined,
        })
        .where(
          and(
            eq(medicationLogs.id, parsedParams.data.id),
            eq(medicationLogs.userId, request.userId),
          ),
        )
        .returning();

      if (!log) {
        return reply.code(404).send({ error: 'Medication log not found' });
      }

      return reply.send(log);
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/medications/log/:id',
    {
      schema: {
        tags: ['medications'],
        summary: 'Remover tomada de medicamento',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const parsed = idParamsSchema.safeParse(request.params);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid medication log id',
          details: parsed.error.flatten(),
        });
      }

      const [deleted] = await db
        .delete(medicationLogs)
        .where(
          and(
            eq(medicationLogs.id, parsed.data.id),
            eq(medicationLogs.userId, request.userId),
          ),
        )
        .returning({ id: medicationLogs.id });

      if (!deleted) {
        return reply.code(404).send({ error: 'Medication log not found' });
      }

      return reply.code(204).send();
    },
  );
};
