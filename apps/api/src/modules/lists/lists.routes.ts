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

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const itemParamsSchema = z.object({
  id: z.string().uuid(),
  itemId: z.string().uuid(),
});

export const listRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/lists',
    {
      schema: {
        tags: ['lists'],
        summary: 'Listar todas as listas do usuário',
      },
    },
    async (request) => {
      return listLists(request.userId);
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

  app.get<{ Params: { id: string } }>(
    '/api/lists/:id',
    {
      schema: {
        tags: ['lists'],
        summary: 'Obter detalhes de uma lista',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const parsed = idParamsSchema.safeParse(request.params);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Invalid id parameter' });
      }

      const list = await getListById(request.userId, parsed.data.id);
      if (!list) {
        return reply.code(404).send({ error: 'List not found' });
      }

      return list;
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/lists/:id',
    {
      schema: {
        tags: ['lists'],
        summary: 'Atualizar uma lista',
        params: toJsonSchema(idParamsSchema),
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
      );
      if (!updated) {
        return reply.code(404).send({ error: 'List not found' });
      }

      return updated;
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/lists/:id',
    {
      schema: {
        tags: ['lists'],
        summary: 'Excluir uma lista',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const parsed = idParamsSchema.safeParse(request.params);
      if (!parsed.success) {
        return reply.code(400).send({ error: 'Invalid id parameter' });
      }

      const deleted = await deleteList(request.userId, parsed.data.id);
      if (!deleted) {
        return reply.code(404).send({ error: 'List not found' });
      }

      return reply.code(204).send();
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/lists/:id/items',
    {
      schema: {
        tags: ['lists'],
        summary: 'Adicionar um item à lista',
        params: toJsonSchema(idParamsSchema),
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
      );
      if (!item) {
        return reply.code(404).send({ error: 'List not found' });
      }

      return reply.code(201).send(item);
    },
  );

  app.patch<{ Params: { id: string; itemId: string } }>(
    '/api/lists/:id/items/:itemId',
    {
      schema: {
        tags: ['lists'],
        summary: 'Atualizar um item da lista',
        params: toJsonSchema(itemParamsSchema),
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
      );
      if (!updated) {
        return reply.code(404).send({ error: 'Item or List not found' });
      }

      return updated;
    },
  );

  app.delete<{ Params: { id: string; itemId: string } }>(
    '/api/lists/:id/items/:itemId',
    {
      schema: {
        tags: ['lists'],
        summary: 'Remover um item da lista',
        params: toJsonSchema(itemParamsSchema),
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
      );
      if (!deleted) {
        return reply.code(404).send({ error: 'Item or List not found' });
      }

      return reply.code(204).send();
    },
  );
};
