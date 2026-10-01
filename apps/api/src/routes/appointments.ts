import { appointmentSchema, appointmentStatusSchema } from '@health-tracker/shared';
import { and, asc, eq } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { db } from '../db/client.js';
import { appointments } from '../db/schema.js';
import { toJsonSchema } from '../lib/swagger-schema.js';

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const listQuerySchema = z.object({
  status: appointmentStatusSchema.optional(),
});

const appointmentUpdateSchema = appointmentSchema
  .partial()
  .refine((values) => Object.keys(values).length > 0, {
    message: 'At least one appointment field must be provided',
  });

export const appointmentRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/appointments',
    {
      schema: {
        tags: ['appointments'],
        summary: 'Listar consultas médicas',
        querystring: toJsonSchema(listQuerySchema),
      },
    },
    async (request, reply) => {
      const parsedQuery = listQuerySchema.safeParse(request.query);
      if (!parsedQuery.success) {
        return reply.code(400).send({
          error: 'Invalid appointments query',
          details: parsedQuery.error.flatten(),
        });
      }

      const conditions = [eq(appointments.userId, request.userId)];
      if (parsedQuery.data.status) {
        conditions.push(eq(appointments.status, parsedQuery.data.status));
      }

      return db
        .select()
        .from(appointments)
        .where(and(...conditions))
        .orderBy(asc(appointments.appointmentAt));
    },
  );

  app.post(
    '/api/appointments',
    {
      schema: {
        tags: ['appointments'],
        summary:
          'Criar consulta médica (cria automaticamente o retorno agendado, se informado)',
        body: toJsonSchema(appointmentSchema),
      },
    },
    async (request, reply) => {
      const parsed = appointmentSchema.safeParse(request.body);

      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid appointment',
          details: parsed.error.flatten(),
        });
      }

      const { returnDate, ...rest } = parsed.data;
      const now = new Date().toISOString();

      const created = db.transaction((tx) => {
        const [appointment] = tx
          .insert(appointments)
          .values({
            id: crypto.randomUUID(),
            userId: request.userId,
            specialty: rest.specialty,
            professionalName: rest.professionalName,
            appointmentAt: new Date(rest.appointmentAt).toISOString(),
            status: rest.status,
            preNotes: rest.preNotes ?? null,
            postNotes: rest.postNotes ?? null,
            returnDate: returnDate ? new Date(returnDate).toISOString() : null,
            createdAt: now,
          })
          .returning()
          .all();

        let returnAppointment = null;
        if (returnDate) {
          const [created] = tx
            .insert(appointments)
            .values({
              id: crypto.randomUUID(),
              userId: request.userId,
              specialty: rest.specialty,
              professionalName: rest.professionalName,
              appointmentAt: new Date(returnDate).toISOString(),
              status: 'scheduled',
              preNotes: null,
              postNotes: null,
              returnDate: null,
              createdAt: now,
            })
            .returning()
            .all();
          returnAppointment = created;
        }

        return { appointment, returnAppointment };
      });

      return reply.code(201).send(created);
    },
  );

  app.put<{ Params: { id: string } }>(
    '/api/appointments/:id',
    {
      schema: {
        tags: ['appointments'],
        summary:
          'Atualizar consulta médica (cria automaticamente o retorno agendado, se informado)',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(appointmentUpdateSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid appointment id',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = appointmentUpdateSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid appointment update',
          details: parsedBody.error.flatten(),
        });
      }

      const [current] = await db
        .select()
        .from(appointments)
        .where(
          and(
            eq(appointments.id, parsedParams.data.id),
            eq(appointments.userId, request.userId),
          ),
        )
        .limit(1);

      if (!current) {
        return reply.code(404).send({ error: 'Appointment not found' });
      }

      const { returnDate, ...rest } = parsedBody.data;
      const now = new Date().toISOString();

      const result = db.transaction((tx) => {
        const [updated] = tx
          .update(appointments)
          .set({
            specialty: rest.specialty,
            professionalName: rest.professionalName,
            appointmentAt: rest.appointmentAt
              ? new Date(rest.appointmentAt).toISOString()
              : undefined,
            status: rest.status,
            preNotes: rest.preNotes,
            postNotes: rest.postNotes,
            returnDate:
              returnDate !== undefined
                ? new Date(returnDate).toISOString()
                : undefined,
          })
          .where(
            and(
              eq(appointments.id, parsedParams.data.id),
              eq(appointments.userId, request.userId),
            ),
          )
          .returning()
          .all();

        let returnAppointment = null;
        if (returnDate) {
          const [created] = tx
            .insert(appointments)
            .values({
              id: crypto.randomUUID(),
              userId: request.userId,
              specialty: rest.specialty ?? current.specialty,
              professionalName: rest.professionalName ?? current.professionalName,
              appointmentAt: new Date(returnDate).toISOString(),
              status: 'scheduled',
              preNotes: null,
              postNotes: null,
              returnDate: null,
              createdAt: now,
            })
            .returning()
            .all();
          returnAppointment = created;
        }

        return { appointment: updated, returnAppointment };
      });

      return reply.send(result);
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/appointments/:id',
    {
      schema: {
        tags: ['appointments'],
        summary: 'Remover consulta médica',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const parsed = idParamsSchema.safeParse(request.params);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid appointment id',
          details: parsed.error.flatten(),
        });
      }

      const [deleted] = await db
        .delete(appointments)
        .where(
          and(
            eq(appointments.id, parsed.data.id),
            eq(appointments.userId, request.userId),
          ),
        )
        .returning({ id: appointments.id });

      if (!deleted) {
        return reply.code(404).send({ error: 'Appointment not found' });
      }

      return reply.code(204).send();
    },
  );
};
