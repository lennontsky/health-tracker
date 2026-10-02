import {
  appointmentSchema,
  appointmentStatusSchema,
  attachmentCategorySchema,
  COMMON_SPECIALTIES,
} from '@health-tracker/shared';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { unlink, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { db } from '../db/client.js';
import { appointmentAttachments, appointments } from '../db/schema.js';
import { toJsonSchema } from '../lib/swagger-schema.js';

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const attachmentParamsSchema = z.object({
  id: z.string().uuid(),
  attachmentId: z.string().uuid(),
});

const listQuerySchema = z.object({
  status: appointmentStatusSchema.optional(),
});

const appointmentUpdateSchema = appointmentSchema
  .partial()
  .refine((values) => Object.keys(values).length > 0, {
    message: 'At least one appointment field must be provided',
  });

const ALLOWED_ATTACHMENT_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const appointmentsUploadDir = fileURLToPath(
  new URL('../../data/uploads/appointments', import.meta.url),
);

type ParsedAttachmentPart = {
  buffer: Buffer;
  filename: string;
  mimetype: string;
  fields: Record<string, string>;
};

async function saveAttachmentFile(
  part: { buffer: Buffer; filename: string; mimetype: string },
) {
  if (!ALLOWED_ATTACHMENT_TYPES.has(part.mimetype)) {
    return null;
  }

  const extension = extname(part.filename) || (part.mimetype === 'application/pdf' ? '.pdf' : '.jpg');
  const uniqueName = `${crypto.randomUUID()}${extension}`;
  const diskPath = join(appointmentsUploadDir, uniqueName);

  await writeFile(diskPath, part.buffer);

  return {
    filePath: `/uploads/appointments/${uniqueName}`,
    fileSize: part.buffer.byteLength,
  };
}

async function deleteAttachmentDiskFile(filePath: string | null) {
  if (!filePath) return;

  const fileName = filePath.replace('/uploads/appointments/', '');
  const diskPath = join(appointmentsUploadDir, fileName);

  try {
    await unlink(diskPath);
  } catch {
    // Se o arquivo não existir fisicamente, ignoramos silenciosamente
  }
}

export const appointmentRoutes: FastifyPluginAsync = async (app) => {
  // Lista especialidades conhecidas (padrão + histórico do usuário)
  app.get(
    '/api/appointments/specialties',
    {
      schema: {
        tags: ['appointments'],
        summary: 'Listar especialidades médicas sugeridas e já utilizadas',
      },
    },
    async (request) => {
      const userAppointments = await db
        .select({ specialty: appointments.specialty })
        .from(appointments)
        .where(eq(appointments.userId, request.userId));

      const userSpecialties = userAppointments
        .map((a) => a.specialty.trim())
        .filter(Boolean);

      const allSpecialties = Array.from(
        new Set([...COMMON_SPECIALTIES, ...userSpecialties]),
      ).sort((a, b) => a.localeCompare(b, 'pt-BR'));

      return allSpecialties;
    },
  );

  app.get(
    '/api/appointments',
    {
      schema: {
        tags: ['appointments'],
        summary: 'Listar consultas médicas com seus anexos',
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

      const appointmentList = await db
        .select()
        .from(appointments)
        .where(and(...conditions))
        .orderBy(asc(appointments.appointmentAt));

      if (appointmentList.length === 0) {
        return [];
      }

      const appointmentIds = appointmentList.map((a) => a.id);
      const attachmentsList = await db
        .select()
        .from(appointmentAttachments)
        .where(
          and(
            eq(appointmentAttachments.userId, request.userId),
            inArray(appointmentAttachments.appointmentId, appointmentIds),
          ),
        )
        .orderBy(desc(appointmentAttachments.createdAt));

      const attachmentsByAppointment = new Map<string, typeof attachmentsList>();
      for (const attachment of attachmentsList) {
        const list = attachmentsByAppointment.get(attachment.appointmentId) ?? [];
        list.push(attachment);
        attachmentsByAppointment.set(attachment.appointmentId, list);
      }

      return appointmentList.map((appointment) => ({
        ...appointment,
        attachments: attachmentsByAppointment.get(appointment.id) ?? [],
      }));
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

        return { appointment: { ...appointment, attachments: [] }, returnAppointment };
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

      const attachmentsList = await db
        .select()
        .from(appointmentAttachments)
        .where(
          and(
            eq(appointmentAttachments.userId, request.userId),
            eq(appointmentAttachments.appointmentId, result.appointment.id),
          ),
        )
        .orderBy(desc(appointmentAttachments.createdAt));

      return reply.send({
        ...result,
        appointment: {
          ...result.appointment,
          attachments: attachmentsList,
        },
      });
    },
  );

  // Upload de anexo para uma consulta
  app.post<{ Params: { id: string } }>(
    '/api/appointments/:id/attachments',
    {
      schema: {
        tags: ['appointments'],
        summary: 'Adicionar anexo (PDF ou imagem) à consulta médica',
        params: toJsonSchema(idParamsSchema),
        consumes: ['multipart/form-data'],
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

      if (!request.isMultipart()) {
        return reply.code(400).send({
          error: 'Request must be multipart/form-data',
        });
      }

      const [appointment] = await db
        .select()
        .from(appointments)
        .where(
          and(
            eq(appointments.id, parsedParams.data.id),
            eq(appointments.userId, request.userId),
          ),
        )
        .limit(1);

      if (!appointment) {
        return reply.code(404).send({ error: 'Appointment not found' });
      }

      const fields: Record<string, string> = {};
      const filesToSave: { buffer: Buffer; filename: string; mimetype: string }[] = [];

      for await (const part of request.parts()) {
        if (part.type === 'file') {
          const buffer = await part.toBuffer();
          filesToSave.push({
            buffer,
            filename: part.filename,
            mimetype: part.mimetype,
          });
        } else {
          fields[part.fieldname] = part.value as string;
        }
      }

      if (filesToSave.length === 0) {
        return reply.code(400).send({ error: 'No files provided' });
      }

      const categoryParsed = attachmentCategorySchema.safeParse(fields.category);
      const category = categoryParsed.success ? categoryParsed.data : 'prescription';

      let expiresAt: string | null = null;
      if (fields.expiresAt) {
        const dateParsed = new Date(fields.expiresAt);
        if (!isNaN(dateParsed.getTime())) {
          expiresAt = dateParsed.toISOString();
        }
      }

      const createdAttachments = [];
      const now = new Date().toISOString();

      for (const file of filesToSave) {
        const saved = await saveAttachmentFile(file);
        if (!saved) {
          return reply.code(400).send({
            error: 'Invalid file type',
            details: {
              allowed: Array.from(ALLOWED_ATTACHMENT_TYPES),
              received: file.mimetype,
            },
          });
        }

        const [attachment] = await db
          .insert(appointmentAttachments)
          .values({
            id: crypto.randomUUID(),
            appointmentId: appointment.id,
            userId: request.userId,
            fileName: fields.fileName || file.filename,
            filePath: saved.filePath,
            fileType: file.mimetype,
            fileSize: saved.fileSize,
            category,
            expiresAt,
            createdAt: now,
          })
          .returning();

        createdAttachments.push(attachment);
      }

      return reply.code(201).send(createdAttachments);
    },
  );

  // Deletar anexo individual
  app.delete<{ Params: { id: string; attachmentId: string } }>(
    '/api/appointments/:id/attachments/:attachmentId',
    {
      schema: {
        tags: ['appointments'],
        summary: 'Remover anexo de uma consulta médica',
        params: toJsonSchema(attachmentParamsSchema),
      },
    },
    async (request, reply) => {
      const parsed = attachmentParamsSchema.safeParse(request.params);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid parameters',
          details: parsed.error.flatten(),
        });
      }

      const [attachment] = await db
        .select()
        .from(appointmentAttachments)
        .where(
          and(
            eq(appointmentAttachments.id, parsed.data.attachmentId),
            eq(appointmentAttachments.appointmentId, parsed.data.id),
            eq(appointmentAttachments.userId, request.userId),
          ),
        )
        .limit(1);

      if (!attachment) {
        return reply.code(404).send({ error: 'Attachment not found' });
      }

      await db
        .delete(appointmentAttachments)
        .where(eq(appointmentAttachments.id, attachment.id));

      await deleteAttachmentDiskFile(attachment.filePath);

      return reply.code(204).send();
    },
  );

  // Remover consulta médica e limpar todos os anexos em disco
  app.delete<{ Params: { id: string } }>(
    '/api/appointments/:id',
    {
      schema: {
        tags: ['appointments'],
        summary: 'Remover consulta médica e todos os seus anexos',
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

      const existingAttachments = await db
        .select()
        .from(appointmentAttachments)
        .where(
          and(
            eq(appointmentAttachments.appointmentId, parsed.data.id),
            eq(appointmentAttachments.userId, request.userId),
          ),
        );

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

      for (const attachment of existingAttachments) {
        await deleteAttachmentDiskFile(attachment.filePath);
      }

      return reply.code(204).send();
    },
  );
};
