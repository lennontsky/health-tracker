import {
  symptomLogSchema,
  symptomSchema,
} from '@health-tracker/shared';
import { and, desc, eq } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { db } from '../db/client.js';
import { medicationLogs, symptomLogs, symptoms } from '../db/schema.js';
import { toJsonSchema } from '../lib/swagger-schema.js';

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const symptomUpdateSchema = symptomSchema
  .partial()
  .refine((values) => Object.keys(values).length > 0, {
    message: 'At least one symptom field must be provided',
  });

const symptomLogUpdateSchema = symptomLogSchema
  .partial()
  .refine((values) => Object.keys(values).length > 0, {
    message: 'At least one symptom log field must be provided',
  });

export const symptomRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/symptoms',
    { schema: { tags: ['symptoms'], summary: 'Listar catálogo de sintomas' } },
    async (request) => {
      return db
        .select()
        .from(symptoms)
        .where(eq(symptoms.userId, request.userId))
        .orderBy(desc(symptoms.createdAt));
    },
  );

  app.post(
    '/api/symptoms',
    {
      schema: {
        tags: ['symptoms'],
        summary: 'Cadastrar sintoma no catálogo',
        body: toJsonSchema(symptomSchema),
      },
    },
    async (request, reply) => {
    const parsed = symptomSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: 'Invalid symptom',
        details: parsed.error.flatten(),
      });
    }

    const [existing] = await db
      .select({ id: symptoms.id })
      .from(symptoms)
      .where(
        and(
          eq(symptoms.userId, request.userId),
          eq(symptoms.name, parsed.data.name),
        ),
      )
      .limit(1);

    if (existing) {
      return reply.code(409).send({ error: 'Symptom already exists' });
    }

    const [symptom] = await db
      .insert(symptoms)
      .values({
        id: crypto.randomUUID(),
        userId: request.userId,
        name: parsed.data.name,
        createdAt: new Date().toISOString(),
      })
      .returning();

    return reply.code(201).send(symptom);
  });

  app.patch<{ Params: { id: string } }>(
    '/api/symptoms/:id',
    {
      schema: {
        tags: ['symptoms'],
        summary: 'Atualizar sintoma do catálogo',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(symptomUpdateSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid symptom id',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = symptomUpdateSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid symptom update',
          details: parsedBody.error.flatten(),
        });
      }

      if (parsedBody.data.name) {
        const [duplicate] = await db
          .select({ id: symptoms.id })
          .from(symptoms)
          .where(
            and(
              eq(symptoms.userId, request.userId),
              eq(symptoms.name, parsedBody.data.name),
            ),
          )
          .limit(1);

        if (duplicate && duplicate.id !== parsedParams.data.id) {
          return reply.code(409).send({ error: 'Symptom already exists' });
        }
      }

      const [symptom] = await db
        .update(symptoms)
        .set(parsedBody.data)
        .where(
          and(
            eq(symptoms.id, parsedParams.data.id),
            eq(symptoms.userId, request.userId),
          ),
        )
        .returning();

      if (!symptom) {
        return reply.code(404).send({ error: 'Symptom not found' });
      }

      return reply.send(symptom);
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/symptoms/:id',
    {
      schema: {
        tags: ['symptoms'],
        summary: 'Remover sintoma do catálogo',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const parsed = idParamsSchema.safeParse(request.params);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid symptom id',
          details: parsed.error.flatten(),
        });
      }

      const [deleted] = await db
        .delete(symptoms)
        .where(
          and(
            eq(symptoms.id, parsed.data.id),
            eq(symptoms.userId, request.userId),
          ),
        )
        .returning({ id: symptoms.id });

      if (!deleted) {
        return reply.code(404).send({ error: 'Symptom not found' });
      }

      return reply.code(204).send();
    },
  );

  app.get(
    '/api/symptoms/log',
    { schema: { tags: ['symptoms'], summary: 'Listar ocorrências de sintomas' } },
    async (request) => {
      return db
        .select({
          id: symptomLogs.id,
          userId: symptomLogs.userId,
          symptomId: symptomLogs.symptomId,
          symptomName: symptoms.name,
          intensity: symptomLogs.intensity,
          loggedAt: symptomLogs.loggedAt,
          medicationLogId: symptomLogs.medicationLogId,
          notes: symptomLogs.notes,
        })
        .from(symptomLogs)
        .innerJoin(
          symptoms,
          and(
            eq(symptomLogs.symptomId, symptoms.id),
            eq(symptomLogs.userId, symptoms.userId),
          ),
        )
        .where(eq(symptomLogs.userId, request.userId))
        .orderBy(desc(symptomLogs.loggedAt));
    },
  );

  app.post(
    '/api/symptoms/log',
    {
      schema: {
        tags: ['symptoms'],
        summary: 'Registrar ocorrência de sintoma',
        body: toJsonSchema(symptomLogSchema),
      },
    },
    async (request, reply) => {
    const parsed = symptomLogSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: 'Invalid symptom log',
        details: parsed.error.flatten(),
      });
    }

    const [symptom] = await db
      .select({ id: symptoms.id })
      .from(symptoms)
      .where(
        and(
          eq(symptoms.userId, request.userId),
          eq(symptoms.name, parsed.data.symptomName),
        ),
      )
      .limit(1);

    if (!symptom) {
      return reply.code(404).send({
        error: 'Symptom not found; create it in the symptom catalog first',
      });
    }

    if (parsed.data.medicationLogId) {
      const [medicationLog] = await db
        .select({ id: medicationLogs.id })
        .from(medicationLogs)
        .where(
          and(
            eq(medicationLogs.id, parsed.data.medicationLogId),
            eq(medicationLogs.userId, request.userId),
          ),
        )
        .limit(1);

      if (!medicationLog) {
        return reply.code(404).send({ error: 'Medication log not found' });
      }
    }

    const [log] = await db
      .insert(symptomLogs)
      .values({
        id: crypto.randomUUID(),
        userId: request.userId,
        symptomId: symptom.id,
        intensity: parsed.data.intensity,
        loggedAt: parsed.data.loggedAt
          ? new Date(parsed.data.loggedAt).toISOString()
          : new Date().toISOString(),
        medicationLogId: parsed.data.medicationLogId ?? null,
        notes: parsed.data.notes ?? null,
      })
      .returning();

    return reply.code(201).send({
      ...log,
      symptomName: parsed.data.symptomName,
    });
  });

  app.patch<{ Params: { id: string } }>(
    '/api/symptoms/log/:id',
    {
      schema: {
        tags: ['symptoms'],
        summary: 'Atualizar ocorrência de sintoma',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(symptomLogUpdateSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid symptom log id',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = symptomLogUpdateSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid symptom log update',
          details: parsedBody.error.flatten(),
        });
      }

      let symptomId: string | undefined;
      if (parsedBody.data.symptomName) {
        const [symptom] = await db
          .select({ id: symptoms.id })
          .from(symptoms)
          .where(
            and(
              eq(symptoms.userId, request.userId),
              eq(symptoms.name, parsedBody.data.symptomName),
            ),
          )
          .limit(1);

        if (!symptom) {
          return reply.code(404).send({ error: 'Symptom not found' });
        }

        symptomId = symptom.id;
      }

      if (parsedBody.data.medicationLogId) {
        const [medicationLog] = await db
          .select({ id: medicationLogs.id })
          .from(medicationLogs)
          .where(
            and(
              eq(medicationLogs.id, parsedBody.data.medicationLogId),
              eq(medicationLogs.userId, request.userId),
            ),
          )
          .limit(1);

        if (!medicationLog) {
          return reply.code(404).send({ error: 'Medication log not found' });
        }
      }

      const [log] = await db
        .update(symptomLogs)
        .set({
          intensity: parsedBody.data.intensity,
          loggedAt: parsedBody.data.loggedAt
            ? new Date(parsedBody.data.loggedAt).toISOString()
            : undefined,
          medicationLogId: parsedBody.data.medicationLogId,
          notes: parsedBody.data.notes,
          symptomId,
        })
        .where(
          and(
            eq(symptomLogs.id, parsedParams.data.id),
            eq(symptomLogs.userId, request.userId),
          ),
        )
        .returning();

      if (!log) {
        return reply.code(404).send({ error: 'Symptom log not found' });
      }

      return reply.send(log);
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/symptoms/log/:id',
    {
      schema: {
        tags: ['symptoms'],
        summary: 'Remover ocorrência de sintoma',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const parsed = idParamsSchema.safeParse(request.params);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid symptom log id',
          details: parsed.error.flatten(),
        });
      }

      const [deleted] = await db
        .delete(symptomLogs)
        .where(
          and(
            eq(symptomLogs.id, parsed.data.id),
            eq(symptomLogs.userId, request.userId),
          ),
        )
        .returning({ id: symptomLogs.id });

      if (!deleted) {
        return reply.code(404).send({ error: 'Symptom log not found' });
      }

      return reply.code(204).send();
    },
  );
};
