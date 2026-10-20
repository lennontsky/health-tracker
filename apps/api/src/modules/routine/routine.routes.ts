import {
  applyRoutinePresetSchema,
  routineBlockInputSchema,
} from '@health-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import {
  applyRoutinePreset,
  createRoutineBlock,
  deleteRoutineBlock,
  getRoutineBlockById,
  getRoutineSummary,
  listRoutineBlocks,
  updateRoutineBlock,
} from './routine.service.js';

const routineQuerySchema = z.object({
  subjectId: z.string().uuid().optional(),
});

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

export const routineRoutes: FastifyPluginAsync = async (app) => {
  // GET /api/routine - Listar blocos de rotina
  app.get<{ Querystring: z.infer<typeof routineQuerySchema> }>(
    '/api/routine',
    {
      schema: {
        tags: ['routine'],
        summary: 'Listar blocos da rotina semanal ideal',
        querystring: toJsonSchema(routineQuerySchema),
      },
    },
    async (request) => {
      const query = routineQuerySchema.safeParse(request.query);
      return listRoutineBlocks(
        request.userId,
        query.success ? query.data.subjectId : undefined,
      );
    },
  );

  // GET /api/routine/summary - Balanço das 168h semanais
  app.get<{ Querystring: z.infer<typeof routineQuerySchema> }>(
    '/api/routine/summary',
    {
      schema: {
        tags: ['routine'],
        summary: 'Obter resumo do balanço de 168 horas semanais da rotina ideal',
        querystring: toJsonSchema(routineQuerySchema),
      },
    },
    async (request) => {
      const query = routineQuerySchema.safeParse(request.query);
      return getRoutineSummary(
        request.userId,
        query.success ? query.data.subjectId : undefined,
      );
    },
  );

  // POST /api/routine - Criar novo bloco
  app.post(
    '/api/routine',
    {
      schema: {
        tags: ['routine'],
        summary: 'Criar um novo bloco de rotina',
        body: toJsonSchema(routineBlockInputSchema),
      },
    },
    async (request, reply) => {
      const parsed = routineBlockInputSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation Error',
          message: parsed.error.issues.map((i) => i.message).join(', '),
          issues: parsed.error.issues,
        });
      }

      const created = await createRoutineBlock(request.userId, parsed.data);
      return reply.code(201).send(created);
    },
  );

  // PUT /api/routine/:id - Atualizar bloco existente
  app.put<{ Params: z.infer<typeof idParamsSchema> }>(
    '/api/routine/:id',
    {
      schema: {
        tags: ['routine'],
        summary: 'Atualizar um bloco de rotina existente',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(routineBlockInputSchema),
      },
    },
    async (request, reply) => {
      const paramsParsed = idParamsSchema.safeParse(request.params);
      if (!paramsParsed.success) {
        return reply.code(400).send({
          error: 'Validation Error',
          message: 'ID inválido',
        });
      }

      const bodyParsed = routineBlockInputSchema.safeParse(request.body);
      if (!bodyParsed.success) {
        return reply.code(400).send({
          error: 'Validation Error',
          message: bodyParsed.error.issues.map((i) => i.message).join(', '),
          issues: bodyParsed.error.issues,
        });
      }

      const updated = await updateRoutineBlock(
        request.userId,
        paramsParsed.data.id,
        bodyParsed.data,
      );

      if (!updated) {
        return reply.code(404).send({
          error: 'Not Found',
          message: 'Bloco de rotina não encontrado',
        });
      }

      return reply.send(updated);
    },
  );

  // DELETE /api/routine/:id - Remover bloco
  app.delete<{ Params: z.infer<typeof idParamsSchema> }>(
    '/api/routine/:id',
    {
      schema: {
        tags: ['routine'],
        summary: 'Excluir um bloco de rotina',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const paramsParsed = idParamsSchema.safeParse(request.params);
      if (!paramsParsed.success) {
        return reply.code(400).send({
          error: 'Validation Error',
          message: 'ID inválido',
        });
      }

      const deleted = await deleteRoutineBlock(
        request.userId,
        paramsParsed.data.id,
      );

      if (!deleted) {
        return reply.code(404).send({
          error: 'Not Found',
          message: 'Bloco de rotina não encontrado',
        });
      }

      return reply.code(204).send();
    },
  );

  // POST /api/routine/presets - Aplicar presets de rotina
  app.post(
    '/api/routine/presets',
    {
      schema: {
        tags: ['routine'],
        summary: 'Aplicar um modelo predefinido de rotina semanal',
        body: toJsonSchema(applyRoutinePresetSchema),
      },
    },
    async (request, reply) => {
      const parsed = applyRoutinePresetSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation Error',
          message: parsed.error.issues.map((i) => i.message).join(', '),
          issues: parsed.error.issues,
        });
      }

      const blocks = await applyRoutinePreset(request.userId, parsed.data);
      return reply.code(201).send(blocks);
    },
  );
};
