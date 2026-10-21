import {
  cycleLogInputSchema,
} from '@health-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import {
  deleteCycleLog,
  getCyclePredictions,
  listCycleLogs,
  upsertCycleLog,
} from './cycle.service.js';

const cycleQuerySchema = z.object({
  subjectId: z.string().uuid().optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

export const cycleRoutes: FastifyPluginAsync = async (app) => {
  // GET /api/cycle
  app.get<{ Querystring: z.infer<typeof cycleQuerySchema> }>(
    '/api/cycle',
    {
      schema: {
        tags: ['cycle'],
        summary: 'Lista histórico de logs de ciclo menstrual',
        querystring: toJsonSchema(cycleQuerySchema),
      },
    },
    async (request) => {
      const query = cycleQuerySchema.safeParse(request.query);
      const subjectHeader = request.headers['x-subject-id'] as string | undefined;
      const subjectId = (query.success ? query.data.subjectId : undefined) || subjectHeader || undefined;

      return listCycleLogs(request.userId, {
        subjectId,
        startDate: query.success ? query.data.startDate : undefined,
        endDate: query.success ? query.data.endDate : undefined,
      });
    },
  );

  // GET /api/cycle/predictions
  app.get<{ Querystring: { subjectId?: string } }>(
    '/api/cycle/predictions',
    {
      schema: {
        tags: ['cycle'],
        summary: 'Retorna previsão de próximas fases e estatísticas do ciclo',
        querystring: toJsonSchema(
          z.object({
            subjectId: z.string().uuid().optional(),
          }),
        ),
      },
    },
    async (request) => {
      const query = request.query as { subjectId?: string };
      const subjectHeader = request.headers['x-subject-id'] as string | undefined;
      const subjectId = query?.subjectId || subjectHeader || undefined;

      return getCyclePredictions(request.userId, subjectId);
    },
  );

  // POST /api/cycle
  app.post(
    '/api/cycle',
    {
      schema: {
        tags: ['cycle'],
        summary: 'Registra ou atualiza o log de ciclo do dia (upsert)',
        body: toJsonSchema(cycleLogInputSchema),
      },
    },
    async (request, reply) => {
      const subjectHeader = request.headers['x-subject-id'] as string | undefined;
      const parsed = cycleLogInputSchema.safeParse(request.body);

      if (!parsed.success) {
        return reply.status(400).send({
          error: 'Validation failed',
          details: parsed.error.format(),
        });
      }

      const input = {
        ...parsed.data,
        subjectId: parsed.data.subjectId || subjectHeader || null,
      };

      const result = await upsertCycleLog(request.userId, input);
      return reply.status(201).send(result);
    },
  );

  // DELETE /api/cycle/:id
  app.delete<{ Params: z.infer<typeof idParamsSchema> }>(
    '/api/cycle/:id',
    {
      schema: {
        tags: ['cycle'],
        summary: 'Exclui um log de ciclo pelo ID',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const params = idParamsSchema.safeParse(request.params);
      if (!params.success) {
        return reply.status(400).send({ error: 'ID inválido' });
      }

      const deleted = await deleteCycleLog(request.userId, params.data.id);
      if (!deleted) {
        return reply.status(404).send({ error: 'Log de ciclo não encontrado' });
      }

      return reply.status(200).send({ success: true });
    },
  );
};
