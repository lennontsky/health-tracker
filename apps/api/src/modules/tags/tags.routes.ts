import { createTagSchema, updateTagSchema } from '@health-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import * as tagsService from './tags.service.js';

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

export const tagRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/tags',
    {
      schema: {
        tags: ['tags'],
        summary: 'Listar tags cadastradas pelo usuário',
      },
    },
    async (request) => {
      return tagsService.listTags(request.userId);
    },
  );

  app.post(
    '/api/tags',
    {
      schema: {
        tags: ['tags'],
        summary: 'Criar nova tag',
        body: toJsonSchema(createTagSchema),
      },
    },
    async (request, reply) => {
      const parsed = createTagSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid tag payload',
          details: parsed.error.flatten(),
        });
      }

      try {
        const created = await tagsService.createTag(request.userId, parsed.data);
        return reply.code(201).send(created);
      } catch (err: any) {
        return reply.code(409).send({ error: err.message });
      }
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/tags/:id',
    {
      schema: {
        tags: ['tags'],
        summary: 'Atualizar tag',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(updateTagSchema),
      },
    },
    async (request, reply) => {
      const paramsParsed = idParamsSchema.safeParse(request.params);
      if (!paramsParsed.success) {
        return reply.code(400).send({ error: 'Invalid tag id' });
      }

      const bodyParsed = updateTagSchema.safeParse(request.body);
      if (!bodyParsed.success) {
        return reply.code(400).send({
          error: 'Invalid tag update payload',
          details: bodyParsed.error.flatten(),
        });
      }

      try {
        const updated = await tagsService.updateTag(
          request.userId,
          paramsParsed.data.id,
          bodyParsed.data,
        );

        if (!updated) {
          return reply.code(404).send({ error: 'Tag not found' });
        }

        return reply.send(updated);
      } catch (err: any) {
        return reply.code(409).send({ error: err.message });
      }
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/tags/:id',
    {
      schema: {
        tags: ['tags'],
        summary: 'Excluir tag',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const paramsParsed = idParamsSchema.safeParse(request.params);
      if (!paramsParsed.success) {
        return reply.code(400).send({ error: 'Invalid tag id' });
      }

      try {
        const deleted = await tagsService.deleteTag(request.userId, paramsParsed.data.id);
        if (!deleted) {
          return reply.code(404).send({ error: 'Tag not found' });
        }
        return reply.code(204).send();
      } catch (err: any) {
        return reply.code(400).send({ error: err.message });
      }
    },
  );
};
