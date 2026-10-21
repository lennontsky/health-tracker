import {
  consumeMealPlanSchema,
  copyWeekMealPlanSchema,
  createMealPlanSchema,
  updateMealPlanSchema,
} from '@health-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import {
  consumeMealPlan,
  copyWeek,
  deleteMealPlan,
  getMealPlanById,
  listMealPlans,
  updateMealPlan,
  upsertMealPlan,
} from './meal-plans.service.js';

const listQuerySchema = z.object({
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'startDate deve estar no formato YYYY-MM-DD'),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'endDate deve estar no formato YYYY-MM-DD'),
});

const idParamSchema = z.object({
  id: z.string().uuid(),
});

export const mealPlansRoutes: FastifyPluginAsync = async (app) => {
  // GET /api/meal-plans - Listar planejamentos de refeição no período
  app.get(
    '/api/meal-plans',
    {
      schema: {
        tags: ['meal-plans'],
        summary: 'Listar planejamentos de refeição da família/usuário no intervalo',
        querystring: toJsonSchema(listQuerySchema),
      },
    },
    async (request, reply) => {
      const parsed = listQuerySchema.safeParse(request.query);
      if (!parsed.success) {
        return reply.code(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: parsed.error.issues[0]?.message || 'Parâmetros de busca inválidos',
        });
      }

      const { startDate, endDate } = parsed.data;
      return listMealPlans(request.userId, startDate, endDate);
    },
  );

  // GET /api/meal-plans/:id - Buscar planejamento por ID
  app.get(
    '/api/meal-plans/:id',
    {
      schema: {
        tags: ['meal-plans'],
        summary: 'Buscar detalhes de um slot planejado',
        params: toJsonSchema(idParamSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({ message: 'ID inválido' });
      }

      const plan = await getMealPlanById(parsedParams.data.id, request.userId);
      if (!plan) {
        return reply.code(404).send({ message: 'Planejamento não encontrado' });
      }

      return plan;
    },
  );

  // POST /api/meal-plans - Criar ou atualizar slot no dia
  app.post(
    '/api/meal-plans',
    {
      schema: {
        tags: ['meal-plans'],
        summary: 'Criar ou atualizar slot planejado no dia',
        body: toJsonSchema(createMealPlanSchema),
      },
    },
    async (request, reply) => {
      const parsed = createMealPlanSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: parsed.error.issues[0]?.message || 'Dados inválidos',
        });
      }

      const result = await upsertMealPlan(request.userId, parsed.data);
      return reply.code(201).send(result);
    },
  );

  // PUT /api/meal-plans/:id - Atualizar detalhes do planejamento
  app.put(
    '/api/meal-plans/:id',
    {
      schema: {
        tags: ['meal-plans'],
        summary: 'Atualizar planejamento existente',
        params: toJsonSchema(idParamSchema),
        body: toJsonSchema(updateMealPlanSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({ message: 'ID inválido' });
      }

      const parsedBody = updateMealPlanSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: parsedBody.error.issues[0]?.message || 'Dados inválidos',
        });
      }

      const updated = await updateMealPlan(
        parsedParams.data.id,
        request.userId,
        parsedBody.data,
      );

      if (!updated) {
        return reply.code(404).send({ message: 'Planejamento não encontrado' });
      }

      return updated;
    },
  );

  // DELETE /api/meal-plans/:id - Deletar planejamento
  app.delete(
    '/api/meal-plans/:id',
    {
      schema: {
        tags: ['meal-plans'],
        summary: 'Deletar planejamento de refeição',
        params: toJsonSchema(idParamSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({ message: 'ID inválido' });
      }

      const deleted = await deleteMealPlan(
        parsedParams.data.id,
        request.userId,
      );

      if (!deleted) {
        return reply.code(404).send({ message: 'Planejamento não encontrado' });
      }

      return reply.code(204).send();
    },
  );

  // POST /api/meal-plans/copy-week - Copiar cardápio da semana anterior
  app.post(
    '/api/meal-plans/copy-week',
    {
      schema: {
        tags: ['meal-plans'],
        summary: 'Copiar planejamento de uma semana para outra',
        body: toJsonSchema(copyWeekMealPlanSchema),
      },
    },
    async (request, reply) => {
      const parsed = copyWeekMealPlanSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: parsed.error.issues[0]?.message || 'Parâmetros de cópia inválidos',
        });
      }

      const result = await copyWeek(request.userId, parsed.data);
      return reply.code(200).send({
        copiedCount: result.length,
        items: result,
      });
    },
  );

  // POST /api/meal-plans/:id/consume - Ação rápida de 1 clique para registrar consumo
  app.post(
    '/api/meal-plans/:id/consume',
    {
      schema: {
        tags: ['meal-plans'],
        summary: 'Registrar consumo em 1 clique a partir do planejamento',
        params: toJsonSchema(idParamSchema),
        body: toJsonSchema(consumeMealPlanSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({ message: 'ID inválido' });
      }

      const parsedBody = consumeMealPlanSchema.safeParse(request.body || {});
      if (!parsedBody.success) {
        return reply.code(400).send({
          statusCode: 400,
          error: 'Bad Request',
          message: parsedBody.error.issues[0]?.message || 'Dados inválidos',
        });
      }

      const result = await consumeMealPlan(
        parsedParams.data.id,
        request.userId,
        parsedBody.data,
      );

      if (!result) {
        return reply.code(404).send({ message: 'Planejamento não encontrado' });
      }

      return reply.code(201).send(result);
    },
  );
};
