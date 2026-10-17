import {
  baseBiometricLogSchema,
  biometricLogSchema,
} from '@health-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import {
  createBiometricLog,
  deleteBiometricLog,
  listBiometricLogs,
} from './biometrics.service.js';

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const listQuerySchema = z.object({
  subjectId: z.string().uuid().optional(),
});

export const biometricRoutes: FastifyPluginAsync = async (app) => {
  const handleList = async (request: any, reply: any) => {
    const parsedQuery = listQuerySchema.safeParse(request.query);
    if (!parsedQuery.success) {
      return reply.code(400).send({
        error: 'Invalid biometrics query',
        details: parsedQuery.error.flatten(),
      });
    }

    return listBiometricLogs(request.userId, parsedQuery.data.subjectId);
  };

  const handleCreate = async (request: any, reply: any) => {
    const parsed = biometricLogSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: 'Invalid biometric log data',
        details: parsed.error.flatten(),
      });
    }

    const created = await createBiometricLog(request.userId, parsed.data);
    return reply.code(201).send(created);
  };

  const handleDelete = async (request: any, reply: any) => {
    const parsed = idParamsSchema.safeParse(request.params);
    if (!parsed.success) {
      return reply.code(400).send({
        error: 'Invalid biometric log id',
        details: parsed.error.flatten(),
      });
    }

    const deleted = await deleteBiometricLog(request.userId, parsed.data.id);
    if (!deleted) {
      return reply.code(404).send({ error: 'Biometric log not found' });
    }

    return reply.code(204).send();
  };

  app.get<{ Querystring: { subjectId?: string } }>(
    '/api/biometrics',
    {
      schema: {
        tags: ['biometrics'],
        summary: 'Listar histórico de registros biométricos (peso e altura)',
        querystring: toJsonSchema(listQuerySchema),
      },
    },
    handleList,
  );

  app.post(
    '/api/biometrics',
    {
      schema: {
        tags: ['biometrics'],
        summary: 'Registrar novo log biométrico (peso e/ou altura)',
        body: toJsonSchema(baseBiometricLogSchema),
      },
    },
    handleCreate,
  );

  app.delete<{ Params: { id: string } }>(
    '/api/biometrics/:id',
    {
      schema: {
        tags: ['biometrics'],
        summary: 'Remover registro biométrico',
        params: toJsonSchema(idParamsSchema),
      },
    },
    handleDelete,
  );

  // Alias sem prefixo /api para compatibilidade direta com clientes que chamem /biometrics
  app.get('/biometrics', { schema: { hide: true } }, handleList);
  app.post('/biometrics', { schema: { hide: true } }, handleCreate);
  app.delete('/biometrics/:id', { schema: { hide: true } }, handleDelete);
};
