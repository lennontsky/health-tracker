import {
  updateHomePreferencesInputSchema,
  userHomePreferencesSchema,
} from '@health-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import {
  getHomePreferences,
  saveHomePreferences,
} from './user-preferences.service.js';

const preferencesQuerySchema = z.object({
  subjectId: z.string().uuid().optional(),
});

export const userPreferencesRoutes: FastifyPluginAsync = async (app) => {
  // GET /api/users/preferences/home - Obter preferências da tela inicial
  app.get<{ Querystring: z.infer<typeof preferencesQuerySchema> }>(
    '/api/users/preferences/home',
    {
      schema: {
        tags: ['user-preferences'],
        summary: 'Obter preferências de visibilidade e ordem da Home',
        querystring: toJsonSchema(preferencesQuerySchema),
        response: {
          200: toJsonSchema(userHomePreferencesSchema),
        },
      },
    },
    async (request) => {
      const query = preferencesQuerySchema.safeParse(request.query);
      const subjectId = query.success ? query.data.subjectId : undefined;
      return getHomePreferences(request.userId, subjectId);
    },
  );

  // PUT /api/users/preferences/home - Atualizar preferências da tela inicial
  app.put<{ Body: z.infer<typeof updateHomePreferencesInputSchema> }>(
    '/api/users/preferences/home',
    {
      schema: {
        tags: ['user-preferences'],
        summary: 'Salvar preferências de visibilidade e ordem da Home',
        body: toJsonSchema(updateHomePreferencesInputSchema),
        response: {
          200: toJsonSchema(userHomePreferencesSchema),
        },
      },
    },
    async (request, reply) => {
      const parsed = updateHomePreferencesInputSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          message: 'Dados de preferências inválidos',
          errors: parsed.error.flatten(),
        });
      }

      const { widgets, subjectId } = parsed.data;
      return saveHomePreferences(request.userId, widgets, subjectId);
    },
  );
};
