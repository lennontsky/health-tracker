import {
  habitInputSchema,
  habitLogInputSchema,
} from '@health-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import {
  checkInHabit,
  createHabit,
  deleteHabit,
  getHabitById,
  getHabitsTodaySummary,
  getTodayDateString,
  listHabits,
  undoCheckInHabit,
  updateHabit,
} from './habits.service.js';

const habitQuerySchema = z.object({
  subjectId: z.string().uuid().optional(),
  includeArchived: z
    .union([z.boolean(), z.string().transform((v) => v === 'true')])
    .optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const checkInBodySchema = z.object({
  completedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  count: z.number().int().min(1).default(1),
  notes: z.string().max(500).optional(),
});

const undoCheckQuerySchema = z.object({
  completedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const habitRoutes: FastifyPluginAsync = async (app) => {
  // GET /api/habits/today-summary
  app.get<{ Querystring: z.infer<typeof habitQuerySchema> }>(
    '/api/habits/today-summary',
    {
      schema: {
        tags: ['habits'],
        summary: 'Resumo dos hábitos do dia para widgets e dashboard',
        querystring: toJsonSchema(habitQuerySchema),
      },
    },
    async (request) => {
      const query = habitQuerySchema.safeParse(request.query);
      return getHabitsTodaySummary(
        request.userId,
        query.success ? query.data.subjectId : undefined,
        query.success ? query.data.date : undefined,
      );
    },
  );

  // GET /api/habits - Listar hábitos
  app.get<{ Querystring: z.infer<typeof habitQuerySchema> }>(
    '/api/habits',
    {
      schema: {
        tags: ['habits'],
        summary: 'Listar hábitos do usuário com progresso e streaks',
        querystring: toJsonSchema(habitQuerySchema),
      },
    },
    async (request) => {
      const query = habitQuerySchema.safeParse(request.query);
      return listHabits(request.userId, query.success ? query.data.subjectId : undefined, {
        includeArchived: query.success ? query.data.includeArchived : false,
        date: query.success ? query.data.date : undefined,
      });
    },
  );

  // POST /api/habits - Criar novo hábito
  app.post(
    '/api/habits',
    {
      schema: {
        tags: ['habits'],
        summary: 'Criar um novo hábito',
        body: toJsonSchema(habitInputSchema),
      },
    },
    async (request, reply) => {
      const parsed = habitInputSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Validation Error',
          message: parsed.error.issues.map((i) => i.message).join(', '),
          issues: parsed.error.issues,
        });
      }

      const created = await createHabit(request.userId, parsed.data);
      return reply.code(201).send(created);
    },
  );

  // GET /api/habits/:id - Detalhes do hábito
  app.get<{ Params: z.infer<typeof idParamsSchema>; Querystring: { date?: string } }>(
    '/api/habits/:id',
    {
      schema: {
        tags: ['habits'],
        summary: 'Buscar detalhes e métricas de um hábito por ID',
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

      const habit = await getHabitById(
        request.userId,
        paramsParsed.data.id,
        request.query?.date,
      );

      if (!habit) {
        return reply.code(404).send({
          error: 'Not Found',
          message: 'Hábito não encontrado',
        });
      }

      return reply.send(habit);
    },
  );

  // PUT /api/habits/:id - Atualizar hábito
  app.put<{ Params: z.infer<typeof idParamsSchema> }>(
    '/api/habits/:id',
    {
      schema: {
        tags: ['habits'],
        summary: 'Atualizar configurações de um hábito',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(habitInputSchema),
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

      const bodyParsed = habitInputSchema.safeParse(request.body);
      if (!bodyParsed.success) {
        return reply.code(400).send({
          error: 'Validation Error',
          message: bodyParsed.error.issues.map((i) => i.message).join(', '),
          issues: bodyParsed.error.issues,
        });
      }

      const updated = await updateHabit(
        request.userId,
        paramsParsed.data.id,
        bodyParsed.data,
      );

      if (!updated) {
        return reply.code(404).send({
          error: 'Not Found',
          message: 'Hábito não encontrado',
        });
      }

      return reply.send(updated);
    },
  );

  // DELETE /api/habits/:id - Excluir hábito
  app.delete<{ Params: z.infer<typeof idParamsSchema> }>(
    '/api/habits/:id',
    {
      schema: {
        tags: ['habits'],
        summary: 'Excluir um hábito e seu histórico de check-ins',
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

      const deleted = await deleteHabit(request.userId, paramsParsed.data.id);
      if (!deleted) {
        return reply.code(404).send({
          error: 'Not Found',
          message: 'Hábito não encontrado',
        });
      }

      return reply.code(204).send();
    },
  );

  // POST /api/habits/:id/check - Check-in do hábito
  app.post<{ Params: z.infer<typeof idParamsSchema>; Body: z.infer<typeof checkInBodySchema> }>(
    '/api/habits/:id/check',
    {
      schema: {
        tags: ['habits'],
        summary: 'Registrar cumprimento de um hábito (check-in)',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(checkInBodySchema),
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

      const bodyParsed = checkInBodySchema.safeParse(request.body || {});
      const completedDate =
        bodyParsed.success && bodyParsed.data.completedDate
          ? bodyParsed.data.completedDate
          : getTodayDateString();

      try {
        const updated = await checkInHabit(request.userId, {
          habitId: paramsParsed.data.id,
          completedDate,
          count: bodyParsed.success ? bodyParsed.data.count : 1,
          notes: bodyParsed.success ? bodyParsed.data.notes : undefined,
        });

        return reply.code(200).send(updated);
      } catch (err: any) {
        return reply.code(404).send({
          error: 'Not Found',
          message: err.message || 'Falha ao registrar check-in',
        });
      }
    },
  );

  // DELETE /api/habits/:id/check - Desfazer check-in
  app.delete<{
    Params: z.infer<typeof idParamsSchema>;
    Querystring: z.infer<typeof undoCheckQuerySchema>;
  }>(
    '/api/habits/:id/check',
    {
      schema: {
        tags: ['habits'],
        summary: 'Desmarcar cumprimento de um hábito (undo check-in)',
        params: toJsonSchema(idParamsSchema),
        querystring: toJsonSchema(undoCheckQuerySchema),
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

      const queryParsed = undoCheckQuerySchema.safeParse(request.query || {});
      const completedDate =
        queryParsed.success && queryParsed.data.completedDate
          ? queryParsed.data.completedDate
          : getTodayDateString();

      try {
        const updated = await undoCheckInHabit(
          request.userId,
          paramsParsed.data.id,
          completedDate,
        );

        return reply.code(200).send(updated);
      } catch (err: any) {
        return reply.code(404).send({
          error: 'Not Found',
          message: err.message || 'Falha ao desfazer check-in',
        });
      }
    },
  );
};
