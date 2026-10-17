import {
  createRecipeSchema,
  updateRecipeSchema,
} from '@health-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import * as recipesService from './recipes.service.js';

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

export const recipeRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/recipes',
    {
      schema: {
        tags: ['recipes'],
        summary: 'Listar receitas do usuário autenticado',
      },
    },
    async (request) => {
      return recipesService.listRecipes(request.userId);
    },
  );

  app.get<{ Params: { id: string } }>(
    '/api/recipes/:id',
    {
      schema: {
        tags: ['recipes'],
        summary: 'Obter detalhes de uma receita com seus ingredientes',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid recipe id',
          details: parsedParams.error.flatten(),
        });
      }

      const recipe = await recipesService.getRecipeById(
        parsedParams.data.id,
        request.userId,
      );

      if (!recipe) {
        return reply.code(404).send({ error: 'Recipe not found' });
      }

      return recipe;
    },
  );

  app.post(
    '/api/recipes',
    {
      schema: {
        tags: ['recipes'],
        summary: 'Criar uma nova receita culinária com ingredientes',
        body: toJsonSchema(createRecipeSchema),
      },
    },
    async (request, reply) => {
      const parsed = createRecipeSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid recipe payload',
          details: parsed.error.flatten(),
        });
      }

      const recipe = await recipesService.createRecipe(
        request.userId,
        parsed.data,
      );

      return reply.code(201).send(recipe);
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/recipes/:id',
    {
      schema: {
        tags: ['recipes'],
        summary: 'Atualizar uma receita existente e seus ingredientes',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(updateRecipeSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid recipe id',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = updateRecipeSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid recipe update',
          details: parsedBody.error.flatten(),
        });
      }

      const updated = await recipesService.updateRecipe(
        parsedParams.data.id,
        request.userId,
        parsedBody.data,
      );

      if (!updated) {
        return reply.code(404).send({ error: 'Recipe not found' });
      }

      return reply.send(updated);
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/recipes/:id',
    {
      schema: {
        tags: ['recipes'],
        summary: 'Remover uma receita culinária',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid recipe id',
          details: parsedParams.error.flatten(),
        });
      }

      const deleted = await recipesService.deleteRecipe(
        parsedParams.data.id,
        request.userId,
      );

      if (!deleted) {
        return reply.code(404).send({ error: 'Recipe not found' });
      }

      return reply.code(204).send();
    },
  );
};
