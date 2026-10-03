import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import { getDashboardData } from './dashboard.service.js';

const dashboardQuerySchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  subjectId: z.string().optional(),
});

const DEFAULT_RANGE_DAYS = 30;

function resolveRange(query: z.infer<typeof dashboardQuerySchema>) {
  const endDate = query.endDate ? new Date(query.endDate) : new Date();
  const startDate = query.startDate
    ? new Date(query.startDate)
    : new Date(endDate.getTime() - DEFAULT_RANGE_DAYS * 24 * 60 * 60 * 1000);

  return {
    startISO: startDate.toISOString(),
    endISO: endDate.toISOString(),
  };
}

export const dashboardRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/dashboard',
    {
      schema: {
        tags: ['dashboard'],
        summary:
          'Dados unificados (humor, medicamentos, sintomas, sono, refeições) para o gráfico',
        querystring: toJsonSchema(dashboardQuerySchema),
      },
    },
    async (request, reply) => {
      const parsedQuery = dashboardQuerySchema.safeParse(request.query);
      if (!parsedQuery.success) {
        return reply.code(400).send({
          error: 'Invalid dashboard query',
          details: parsedQuery.error.flatten(),
        });
      }

      const { startISO, endISO } = resolveRange(parsedQuery.data);
      const userId = request.userId;
      const { subjectId } = parsedQuery.data;

      const data = await getDashboardData(userId, startISO, endISO, subjectId);

      return {
        range: { startDate: startISO, endDate: endISO },
        mood: data.moodEntries,
        medications: data.medicationEntries,
        symptoms: data.symptomEntries,
        sleep: data.sleepEntries,
        meals: data.mealEntries,
        activities: data.activityEntries,
        substances: data.substanceEntries,
        upcomingAppointments: data.upcomingAppointments,
      };
    },
  );
};
