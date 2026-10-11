import { createEventSchema, updateEventSchema } from '@health-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import * as eventsService from './events.service.js';

const idParamsSchema = z.object({
  id: z.string().min(1),
});

const listEventsQuerySchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  subjectId: z.string().uuid().optional(),
});

export const eventRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/events',
    {
      schema: {
        tags: ['events'],
        summary: 'Listar eventos do calendário',
        querystring: toJsonSchema(listEventsQuerySchema),
      },
    },
    async (request, reply) => {
      const parsedQuery = listEventsQuerySchema.safeParse(request.query);
      if (!parsedQuery.success) {
        return reply.code(400).send({
          error: 'Invalid events query',
          details: parsedQuery.error.flatten(),
        });
      }

      return eventsService.listEvents(request.userId, parsedQuery.data);
    },
  );

  app.get<{ Params: { id: string } }>(
    '/api/events/:id',
    {
      schema: {
        tags: ['events'],
        summary: 'Obter evento por ID',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const paramsParsed = idParamsSchema.safeParse(request.params);
      if (!paramsParsed.success) {
        return reply.code(400).send({ error: 'Invalid event id' });
      }

      const event = await eventsService.getEventById(request.userId, paramsParsed.data.id);
      if (!event) {
        return reply.code(404).send({ error: 'Event not found' });
      }

      return reply.send(event);
    },
  );

  app.post(
    '/api/events/upload',
    {
      schema: {
        tags: ['events'],
        summary: 'Upload de foto de evento ou treino',
        consumes: ['multipart/form-data'],
      },
    },
    async (request, reply) => {
      if (!request.isMultipart()) {
        return reply.code(400).send({ error: 'Request must be multipart/form-data' });
      }

      let photoData: { buffer: Buffer; filename: string; mimetype: string } | null = null;
      for await (const part of request.parts()) {
        if (part.type === 'file') {
          const buffer = await part.toBuffer();
          photoData = {
            buffer,
            filename: part.filename,
            mimetype: part.mimetype,
          };
          break;
        }
      }

      if (!photoData) {
        return reply.code(400).send({ error: 'Nenhum arquivo de imagem enviado' });
      }

      const result = await eventsService.uploadEventPhoto(photoData);
      if ('error' in result && result.error === 'invalid_type') {
        return reply.code(400).send({
          error: 'Tipo de imagem inválido. Formatos suportados: JPEG, PNG, WEBP, GIF',
        });
      }

      return reply.code(201).send(result);
    },
  );

  app.post(
    '/api/events',
    {
      schema: {
        tags: ['events'],
        summary: 'Criar novo evento no calendário',
        body: toJsonSchema(createEventSchema),
      },
    },
    async (request, reply) => {
      const parsed = createEventSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid event payload',
          details: parsed.error.flatten(),
        });
      }

      const created = await eventsService.createEvent(request.userId, parsed.data);
      return reply.code(201).send(created);
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/events/:id',
    {
      schema: {
        tags: ['events'],
        summary: 'Atualizar evento',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(updateEventSchema),
      },
    },
    async (request, reply) => {
      const paramsParsed = idParamsSchema.safeParse(request.params);
      if (!paramsParsed.success) {
        return reply.code(400).send({ error: 'Invalid event id' });
      }

      const bodyParsed = updateEventSchema.safeParse(request.body);
      if (!bodyParsed.success) {
        return reply.code(400).send({
          error: 'Invalid event update payload',
          details: bodyParsed.error.flatten(),
        });
      }

      const updated = await eventsService.updateEvent(
        request.userId,
        paramsParsed.data.id,
        bodyParsed.data,
      );

      if (!updated) {
        return reply.code(404).send({ error: 'Event not found' });
      }

      return reply.send(updated);
    },
  );

  app.delete<{ Params: { id: string }; Querystring: { scope?: string; from?: string } }>(
    '/api/events/:id',
    {
      schema: {
        tags: ['events'],
        summary: 'Excluir evento',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const paramsParsed = idParamsSchema.safeParse(request.params);
      if (!paramsParsed.success) {
        return reply.code(400).send({ error: 'Invalid event id' });
      }

      const { scope, from } = request.query as { scope?: string; from?: string };
      const deleted = await eventsService.deleteEvent(request.userId, paramsParsed.data.id, scope, from);
      if (!deleted) {
        return reply.code(404).send({ error: 'Event not found' });
      }

      return reply.code(204).send();
    },
  );
};
