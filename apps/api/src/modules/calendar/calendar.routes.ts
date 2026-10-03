import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import * as calendarService from './calendar.service.js';

const calendarQuerySchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  subjectId: z.string().uuid().optional(),
});

export const calendarRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/calendar',
    {
      schema: {
        tags: ['calendar'],
        summary: 'Feed unificado do calendário (eventos e consultas)',
        querystring: toJsonSchema(calendarQuerySchema),
      },
    },
    async (request, reply) => {
      const parsedQuery = calendarQuerySchema.safeParse(request.query);
      if (!parsedQuery.success) {
        return reply.code(400).send({
          error: 'Invalid calendar query',
          details: parsedQuery.error.flatten(),
        });
      }

      const feed = await calendarService.getCalendarFeed(request.userId, parsedQuery.data);
      return reply.send(feed);
    },
  );
};
