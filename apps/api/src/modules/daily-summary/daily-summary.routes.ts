import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import type { DailySummaryResponse } from '@health-tracker/shared';
import { getDailySummary } from './daily-summary.service.js';

const dailySummaryQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  tzOffset: z.coerce.number().int().optional(),
  subjectId: z.string().optional(),
  scope: z.enum(['mine', 'family']).optional().default('mine'),
});

export const dailySummaryRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/daily-summary',
    {
      schema: {
        tags: ['dashboard'],
        summary: 'Resumo diário: medicamentos pendentes, timeline do dia e estatísticas',
        querystring: toJsonSchema(dailySummaryQuerySchema),
      },
    },
    async (request, reply): Promise<DailySummaryResponse | void> => {
      const parsedQuery = dailySummaryQuerySchema.safeParse(request.query);
      if (!parsedQuery.success) {
        return reply.code(400).send({
          error: 'Invalid daily summary query',
          details: parsedQuery.error.flatten(),
        });
      }

      const { date, tzOffset, subjectId, scope } = parsedQuery.data;
      const userId = request.userId;

      return getDailySummary(userId, date, tzOffset, subjectId, scope);
    },
  );
};

