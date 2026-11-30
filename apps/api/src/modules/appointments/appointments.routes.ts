import {
  appointmentPrepItemInputSchema,
  appointmentPrepSectionInputSchema,
  appointmentSchema,
  appointmentStatusSchema,
  applyAppointmentPrepTemplateSchema,
  attachmentCategorySchema,
  updateAppointmentPrepItemSchema,
  updateAppointmentPrepSectionSchema,
  updateAppointmentSchema,
} from '@health-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import * as appointmentsService from './appointments.service.js';

const appointmentIdRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(_occ_\d+)?$/i;

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const appointmentIdParamsSchema = z.object({
  id: z.string().regex(appointmentIdRegex, 'Invalid appointment id'),
});

const prepSectionParamsSchema = z.object({
  id: z.string().regex(appointmentIdRegex, 'Invalid appointment id'),
  sectionId: z.string().uuid(),
});

const prepItemParamsSchema = z.object({
  id: z.string().regex(appointmentIdRegex, 'Invalid appointment id'),
  itemId: z.string().uuid(),
});

const detailQuerySchema = z.object({
  subjectId: z.string().optional(),
});

const attachmentParamsSchema = z.object({
  id: z.string().uuid(),
  attachmentId: z.string().uuid(),
});

const listQuerySchema = z.object({
  status: appointmentStatusSchema.optional(),
  subjectId: z.string().optional(),
});

const appointmentUpdateSchema = updateAppointmentSchema
  .refine((values) => Object.keys(values).length > 0, {
    message: 'At least one appointment field must be provided',
  });


const ALLOWED_ATTACHMENT_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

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
      return appointmentsService.listSpecialties(request.userId);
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

      const appointments = await appointmentsService.listAppointments(
        request.userId,
        parsedQuery.data.status,
        parsedQuery.data.subjectId,
      );

      return appointments;
    },
  );

  app.get<{ Params: { id: string }; Querystring: { subjectId?: string } }>(
    '/api/appointments/:id',
    {
      schema: {
        tags: ['appointments'],
        summary: 'Obter detalhes completos de uma consulta com anexos e roteiro pré-consulta',
        params: toJsonSchema(appointmentIdParamsSchema),
        querystring: toJsonSchema(detailQuerySchema),
      },
    },
    async (request, reply) => {
      const parsedParams = appointmentIdParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid appointment id',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedQuery = detailQuerySchema.safeParse(request.query);
      if (!parsedQuery.success) {
        return reply.code(400).send({
          error: 'Invalid appointment detail query',
          details: parsedQuery.error.flatten(),
        });
      }

      const detail = await appointmentsService.getAppointmentDetail(
        request.userId,
        parsedParams.data.id,
        parsedQuery.data.subjectId,
      );

      if (!detail) {
        return reply.code(404).send({ error: 'Appointment not found' });
      }

      return detail;
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/appointments/:id/prep-sections',
    {
      schema: {
        tags: ['appointments'],
        summary: 'Criar uma nova aba temática no roteiro pré-consulta',
        params: toJsonSchema(appointmentIdParamsSchema),
        body: toJsonSchema(appointmentPrepSectionInputSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = appointmentIdParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid appointment id',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = appointmentPrepSectionInputSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid prep section',
          details: parsedBody.error.flatten(),
        });
      }

      const created = await appointmentsService.createPrepSection(
        request.userId,
        parsedParams.data.id,
        parsedBody.data,
      );

      if (!created) {
        return reply.code(404).send({ error: 'Appointment not found' });
      }

      return reply.code(201).send(created);
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/appointments/:id/prep-sections/apply-template',
    {
      schema: {
        tags: ['appointments'],
        summary: 'Aplicar abas sugeridas conforme a especialidade da consulta',
        params: toJsonSchema(appointmentIdParamsSchema),
        body: toJsonSchema(applyAppointmentPrepTemplateSchema.optional()),
      },
    },
    async (request, reply) => {
      const parsedParams = appointmentIdParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid appointment id',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = applyAppointmentPrepTemplateSchema.optional().safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid template request',
          details: parsedBody.error.flatten(),
        });
      }

      const sections = await appointmentsService.applyPrepTemplate(
        request.userId,
        parsedParams.data.id,
        parsedBody.data?.specialty,
      );

      if (!sections) {
        return reply.code(404).send({ error: 'Appointment not found' });
      }

      return reply.code(201).send(sections);
    },
  );

  app.patch<{ Params: { id: string; sectionId: string } }>(
    '/api/appointments/:id/prep-sections/:sectionId',
    {
      schema: {
        tags: ['appointments'],
        summary: 'Atualizar nome ou posição de uma aba do roteiro pré-consulta',
        params: toJsonSchema(prepSectionParamsSchema),
        body: toJsonSchema(updateAppointmentPrepSectionSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = prepSectionParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid parameters',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = updateAppointmentPrepSectionSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid prep section update',
          details: parsedBody.error.flatten(),
        });
      }

      const updated = await appointmentsService.updatePrepSection(
        request.userId,
        parsedParams.data.id,
        parsedParams.data.sectionId,
        parsedBody.data,
      );

      if (!updated) {
        return reply.code(404).send({ error: 'Prep section not found' });
      }

      return reply.send(updated);
    },
  );

  app.delete<{ Params: { id: string; sectionId: string } }>(
    '/api/appointments/:id/prep-sections/:sectionId',
    {
      schema: {
        tags: ['appointments'],
        summary: 'Remover aba do roteiro pré-consulta e seus tópicos',
        params: toJsonSchema(prepSectionParamsSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = prepSectionParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid parameters',
          details: parsedParams.error.flatten(),
        });
      }

      const deleted = await appointmentsService.deletePrepSection(
        request.userId,
        parsedParams.data.id,
        parsedParams.data.sectionId,
      );

      if (!deleted) {
        return reply.code(404).send({ error: 'Prep section not found' });
      }

      return reply.code(204).send();
    },
  );

  app.post<{ Params: { id: string; sectionId: string } }>(
    '/api/appointments/:id/prep-sections/:sectionId/items',
    {
      schema: {
        tags: ['appointments'],
        summary: 'Adicionar um novo tópico em uma aba do roteiro pré-consulta',
        params: toJsonSchema(prepSectionParamsSchema),
        body: toJsonSchema(appointmentPrepItemInputSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = prepSectionParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid parameters',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = appointmentPrepItemInputSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid prep item',
          details: parsedBody.error.flatten(),
        });
      }

      const created = await appointmentsService.createPrepItem(
        request.userId,
        parsedParams.data.id,
        parsedParams.data.sectionId,
        parsedBody.data,
      );

      if (!created) {
        return reply.code(404).send({ error: 'Prep section not found' });
      }

      return reply.code(201).send(created);
    },
  );

  app.patch<{ Params: { id: string; itemId: string } }>(
    '/api/appointments/:id/prep-items/:itemId',
    {
      schema: {
        tags: ['appointments'],
        summary: 'Atualizar tópico ou marcar/desmarcar no roteiro pré-consulta',
        params: toJsonSchema(prepItemParamsSchema),
        body: toJsonSchema(updateAppointmentPrepItemSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = prepItemParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid parameters',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = updateAppointmentPrepItemSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid prep item update',
          details: parsedBody.error.flatten(),
        });
      }

      const updated = await appointmentsService.updatePrepItem(
        request.userId,
        parsedParams.data.id,
        parsedParams.data.itemId,
        parsedBody.data,
      );

      if (!updated) {
        return reply.code(404).send({ error: 'Prep item not found' });
      }

      return reply.send(updated);
    },
  );

  app.delete<{ Params: { id: string; itemId: string } }>(
    '/api/appointments/:id/prep-items/:itemId',
    {
      schema: {
        tags: ['appointments'],
        summary: 'Remover um tópico do roteiro pré-consulta',
        params: toJsonSchema(prepItemParamsSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = prepItemParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid parameters',
          details: parsedParams.error.flatten(),
        });
      }

      const deleted = await appointmentsService.deletePrepItem(
        request.userId,
        parsedParams.data.id,
        parsedParams.data.itemId,
      );

      if (!deleted) {
        return reply.code(404).send({ error: 'Prep item not found' });
      }

      return reply.code(204).send();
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

      const created = await appointmentsService.createAppointment(
        request.userId,
        parsed.data,
      );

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

      const result = await appointmentsService.updateAppointment(
        request.userId,
        parsedParams.data.id,
        parsedBody.data,
      );

      if (!result) {
        return reply.code(404).send({ error: 'Appointment not found' });
      }

      return reply.send(result);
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

      const appointment = await appointmentsService.getAppointment(
        request.userId,
        parsedParams.data.id,
      );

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

      const result = await appointmentsService.createAttachments(
        request.userId,
        parsedParams.data.id,
        filesToSave,
        {
          category,
          fileName: fields.fileName,
          expiresAt: fields.expiresAt,
        }
      );

      if ('error' in result) {
        return reply.code(400).send({
          error: result.error,
          details: {
            allowed: Array.from(ALLOWED_ATTACHMENT_TYPES),
            received: result.mimetype,
          },
        });
      }

      return reply.code(201).send(result.attachments);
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

      const success = await appointmentsService.deleteAttachment(
        request.userId,
        parsed.data.id,
        parsed.data.attachmentId,
      );

      if (!success) {
        return reply.code(404).send({ error: 'Attachment not found' });
      }

      return reply.code(204).send();
    },
  );

  // Remover consulta médica e limpar todos os anexos em disco
  app.delete<{ Params: { id: string }; Querystring: { scope?: string; from?: string } }>(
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

      const { scope, from } = request.query as { scope?: string; from?: string };

      const success = await appointmentsService.deleteAppointment(
        request.userId,
        parsed.data.id,
        scope,
        from,
      );

      if (!success) {
        return reply.code(404).send({ error: 'Appointment not found' });
      }

      return reply.code(204).send();
    },
  );
};
