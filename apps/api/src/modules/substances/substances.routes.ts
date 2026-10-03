import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import { substanceLogSchema, type SubstanceLog } from '@health-tracker/shared';
import * as substancesService from './substances.service.js';

const idParamSchema = z.object({ id: z.string().uuid() });

const listQuerySchema = z.object({
  subjectId: z.string().optional(),
});

export const substanceRoutes: FastifyPluginAsync = async (app) => {
  app.get<{ Querystring: { subjectId?: string } }>(
    '/api/substances/log',
    {
      schema: {
        tags: ['substances'],
        summary: 'Listar registros de substâncias',
        querystring: toJsonSchema(listQuerySchema),
      },
    },
    async (request, reply): Promise<SubstanceLog[]> => {
      const { subjectId } = request.query;
      const logs = await substancesService.listSubstanceLogs(request.userId, subjectId);
      return logs;
    },
  );

  app.post(
    '/api/substances/log',
    {
      schema: {
        tags: ['substances'],
        summary: 'Criar um registro de substância',
        body: toJsonSchema(substanceLogSchema),
      },
    },
    async (request, reply): Promise<SubstanceLog> => {
      const parsedBody = substanceLogSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid substance log data',
          details: parsedBody.error.flatten(),
        });
      }

      const newLog = await substancesService.createSubstanceLog(request.userId, parsedBody.data);
      return reply.code(201).send(newLog);
    },
  );

  app.patch(
    '/api/substances/log/:id',
    {
      schema: {
        tags: ['substances'],
        summary: 'Atualizar um registro de substância',
        params: toJsonSchema(idParamSchema),
        body: toJsonSchema(substanceLogSchema.partial()),
      },
    },
    async (request, reply): Promise<SubstanceLog> => {
      const { id } = idParamSchema.parse(request.params);
      const parsedBody = substanceLogSchema.partial().safeParse(request.body);

      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid substance log data',
          details: parsedBody.error.flatten(),
        });
      }

      const updatedLog = await substancesService.updateSubstanceLog(request.userId, id, parsedBody.data);
      
      if (!updatedLog) {
        return reply.code(404).send({ error: 'Log not found' });
      }

      return updatedLog;
    },
  );

  app.delete(
    '/api/substances/log/:id',
    {
      schema: {
        tags: ['substances'],
        summary: 'Deletar um registro de substância',
        params: toJsonSchema(idParamSchema),
      },
    },
    async (request, reply): Promise<{ success: boolean }> => {
      const { id } = idParamSchema.parse(request.params);
      
      const success = await substancesService.deleteSubstanceLog(request.userId, id);

      if (!success) {
        return reply.code(404).send({ error: 'Log not found' });
      }

      return { success: true };
    },
  );
};

