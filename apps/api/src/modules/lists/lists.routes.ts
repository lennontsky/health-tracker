import {
  createListItemSchema,
  createListSchema,
  updateListItemSchema,
  updateListSchema,
} from '@health-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import {
  createList,
  createListItem,
  deleteList,
  deleteListItem,
  getListById,
  listLists,
  updateList,
  updateListItem,
} from './lists.service.js';

const listQuerySchema = z.object({
  subjectId: z.string().optional(),
  eventId: z.string().optional(),
  archived: z
    .preprocess(
      (val) => (val === 'true' || val === true ? true : val === 'false' || val === false ? false : undefined),
      z.boolean().optional(),
    ),
});

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const itemParamsSchema = z.object({
  id: z.string().uuid(),
  itemId: z.string().uuid(),
});

export const listRoutes: FastifyPluginAsync = async (app) => {
  app.get<{ Querystring: { subjectId?: string; eventId?: string; archived?: boolean | string } }>(
    '/api/lists',
    {
      schema: {
        tags: ['lists'],
        summary: 'Listar todas as listas do usuário',
        querystring: toJsonSchema(listQuerySchema),
      },
    },
    async (request) => {
      const parsed = listQuerySchema.safeParse(request.query);
      const query = parsed.success ? parsed.data : request.query;
      return listLists(request.userId, query?.subjectId, {
        eventId: query?.eventId,
        archived: query?.archived,
      });
    },
  );

  app.post(
    '/api/lists',
    {
      schema: {
        tags: ['lists'],
        summary: 'Criar uma nova lista',
        body: toJsonSchema(createListSchema),
      },
    },
    async (request, reply) => {
      const parsed = createListSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid list data',
          details: parsed.error.flatten(),
        });
      }

      const list = await createList(request.userId, parsed.data);
      return reply.code(201).send(list);
    },
  );

  app.get<{ Params: { id: string }; Querystring: { subjectId?: string } }>(
    '/api/lists/:id',
    {
      schema: {
        tags: ['lists'],
        summary: 'Obter detalhes de uma lista',
        params: toJsonSchema(idParamsSchema),
        querystring: toJsonSchema(listQuerySchema),
      },
    },
    async (request, reply) => {
      const parsed = idParamsSchema.safeParse(request.params);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Invalid id parameter' });
      }

      const list = await getListById(request.userId, parsed.data.id, request.query?.subjectId);
      if (!list) {
        return reply.code(404).send({ error: 'List not found' });
      }

      return list;
    },
  );

  app.patch<{ Params: { id: string }; Querystring: { subjectId?: string } }>(
    '/api/lists/:id',
    {
      schema: {
        tags: ['lists'],
        summary: 'Atualizar uma lista',
        params: toJsonSchema(idParamsSchema),
        querystring: toJsonSchema(listQuerySchema),
        body: toJsonSchema(updateListSchema),
      },
    },
    async (request, reply) => {
      const paramParsed = idParamsSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.code(400).send({ error: 'Invalid id parameter' });
      }

      const bodyParsed = updateListSchema.safeParse(request.body);
      if (!bodyParsed.success) {
        return reply.code(400).send({
          error: 'Invalid update data',
          details: bodyParsed.error.flatten(),
        });
      }

      const updated = await updateList(
        request.userId,
        paramParsed.data.id,
        bodyParsed.data,
        request.query?.subjectId,
      );
      if (!updated) {
        return reply.code(404).send({ error: 'List not found' });
      }

      return updated;
    },
  );

  app.delete<{ Params: { id: string }; Querystring: { subjectId?: string } }>(
    '/api/lists/:id',
    {
      schema: {
        tags: ['lists'],
        summary: 'Excluir uma lista',
        params: toJsonSchema(idParamsSchema),
        querystring: toJsonSchema(listQuerySchema),
      },
    },
    async (request, reply) => {
      const parsed = idParamsSchema.safeParse(request.params);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Invalid id parameter' });
      }

      const deleted = await deleteList(request.userId, parsed.data.id, request.query?.subjectId);
      if (!deleted) {
        return reply.code(404).send({ error: 'List not found' });
      }

      return reply.code(204).send();
    },
  );

  app.post<{ Params: { id: string }; Querystring: { subjectId?: string } }>(
    '/api/lists/:id/items',
    {
      schema: {
        tags: ['lists'],
        summary: 'Adicionar um item à lista',
        params: toJsonSchema(idParamsSchema),
        querystring: toJsonSchema(listQuerySchema),
        body: toJsonSchema(createListItemSchema),
      },
    },
    async (request, reply) => {
      const paramParsed = idParamsSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.code(400).send({ error: 'Invalid id parameter' });
      }

      const bodyParsed = createListItemSchema.safeParse(request.body);
      if (!bodyParsed.success) {
        return reply.code(400).send({
          error: 'Invalid item data',
          details: bodyParsed.error.flatten(),
        });
      }

      const item = await createListItem(
        request.userId,
        paramParsed.data.id,
        bodyParsed.data,
        request.query?.subjectId,
      );
      if (!item) {
        return reply.code(404).send({ error: 'List not found' });
      }

      return reply.code(201).send(item);
    },
  );

  app.patch<{ Params: { id: string; itemId: string }; Querystring: { subjectId?: string } }>(
    '/api/lists/:id/items/:itemId',
    {
      schema: {
        tags: ['lists'],
        summary: 'Atualizar um item da lista',
        params: toJsonSchema(itemParamsSchema),
        querystring: toJsonSchema(listQuerySchema),
        body: toJsonSchema(updateListItemSchema),
      },
    },
    async (request, reply) => {
      const paramParsed = itemParamsSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.code(400).send({ error: 'Invalid parameters' });
      }

      const bodyParsed = updateListItemSchema.safeParse(request.body);
      if (!bodyParsed.success) {
        return reply.code(400).send({
          error: 'Invalid update item data',
          details: bodyParsed.error.flatten(),
        });
      }

      const updated = await updateListItem(
        request.userId,
        paramParsed.data.id,
        paramParsed.data.itemId,
        bodyParsed.data,
        request.query?.subjectId,
      );
      if (!updated) {
        return reply.code(404).send({ error: 'Item or List not found' });
      }

      return updated;
    },
  );

  app.delete<{ Params: { id: string; itemId: string }; Querystring: { subjectId?: string } }>(
    '/api/lists/:id/items/:itemId',
    {
      schema: {
        tags: ['lists'],
        summary: 'Remover um item da lista',
        params: toJsonSchema(itemParamsSchema),
        querystring: toJsonSchema(listQuerySchema),
      },
    },
    async (request, reply) => {
      const paramParsed = itemParamsSchema.safeParse(request.params);
      if (!paramParsed.success) {
        return reply.code(400).send({ error: 'Invalid parameters' });
      }

      const deleted = await deleteListItem(
        request.userId,
        paramParsed.data.id,
        paramParsed.data.itemId,
        request.query?.subjectId,
      );
      if (!deleted) {
        return reply.code(404).send({ error: 'Item or List not found' });
      }

      return reply.code(204).send();
    },
  );
};
