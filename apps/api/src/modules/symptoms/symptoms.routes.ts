import {
  symptomLogSchema,
  symptomSchema,
} from '@health-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import * as symptomService from './symptoms.service.js';

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const symptomUpdateSchema = symptomSchema
  .partial()
  .refine((values) => Object.keys(values).length > 0, {
    message: 'At least one symptom field must be provided',
  });

const symptomLogUpdateSchema = symptomLogSchema
  .partial()
  .refine((values) => Object.keys(values).length > 0, {
    message: 'At least one symptom log field must be provided',
  });

const listQuerySchema = z.object({
  subjectId: z.string().optional(),
});

export const symptomRoutes: FastifyPluginAsync = async (app) => {
  app.get<{ Querystring: { subjectId?: string } }>(
    '/api/symptoms',
    {
      schema: {
        tags: ['symptoms'],
        summary: 'Listar catálogo de sintomas',
        querystring: toJsonSchema(listQuerySchema),
      },
    },
    async (request) => {
      const { subjectId } = request.query;
      return symptomService.listSymptoms(request.userId, subjectId);
    },
  );

  app.post(
    '/api/symptoms',
    {
      schema: {
        tags: ['symptoms'],
        summary: 'Cadastrar sintoma no catálogo',
        body: toJsonSchema(symptomSchema),
      },
    },
    async (request, reply) => {
      const parsed = symptomSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid symptom',
          details: parsed.error.flatten(),
        });
      }

      const existing = await symptomService.findSymptomByName(
        request.userId,
        parsed.data.name,
        parsed.data.subjectId,
        true,
      );

      if (existing) {
        return reply.code(409).send({ error: 'Symptom already exists' });
      }

      const symptom = await symptomService.createSymptom(
        request.userId,
        parsed.data.name,
        parsed.data.subjectId,
      );

      return reply.code(201).send(symptom);
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/symptoms/:id',
    {
      schema: {
        tags: ['symptoms'],
        summary: 'Atualizar sintoma do catálogo',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(symptomUpdateSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid symptom id',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = symptomUpdateSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid symptom update',
          details: parsedBody.error.flatten(),
        });
      }

      if (parsedBody.data.name) {
        const duplicate = await symptomService.findSymptomByName(
          request.userId,
          parsedBody.data.name,
        );

        if (duplicate && duplicate.id !== parsedParams.data.id) {
          return reply.code(409).send({ error: 'Symptom already exists' });
        }
      }

      const symptom = await symptomService.updateSymptom(
        request.userId,
        parsedParams.data.id,
        parsedBody.data,
      );

      if (!symptom) {
        return reply.code(404).send({ error: 'Symptom not found' });
      }

      return reply.send(symptom);
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/symptoms/:id',
    {
      schema: {
        tags: ['symptoms'],
        summary: 'Remover sintoma do catálogo',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const parsed = idParamsSchema.safeParse(request.params);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid symptom id',
          details: parsed.error.flatten(),
        });
      }

      const deleted = await symptomService.deleteSymptom(
        request.userId,
        parsed.data.id,
      );

      if (!deleted) {
        return reply.code(404).send({ error: 'Symptom not found' });
      }

      return reply.code(204).send();
    },
  );

  app.get<{ Querystring: { subjectId?: string } }>(
    '/api/symptoms/log',
    {
      schema: {
        tags: ['symptoms'],
        summary: 'Listar ocorrências de sintomas',
        querystring: toJsonSchema(listQuerySchema),
      },
    },
    async (request) => {
      const { subjectId } = request.query;
      return symptomService.listSymptomLogs(request.userId, subjectId);
    },
  );

  app.post(
    '/api/symptoms/log',
    {
      schema: {
        tags: ['symptoms'],
        summary: 'Registrar ocorrência de sintoma',
        body: toJsonSchema(symptomLogSchema),
      },
    },
    async (request, reply) => {
      const parsed = symptomLogSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid symptom log',
          details: parsed.error.flatten(),
        });
      }

      const symptom = await symptomService.findSymptomByName(
        request.userId,
        parsed.data.symptomName,
        parsed.data.subjectId,
      );

      if (!symptom) {
        return reply.code(404).send({
          error: 'Symptom not found; create it in the symptom catalog first',
        });
      }

      if (parsed.data.medicationLogId) {
        const medicationLog = await symptomService.findMedicationLogById(
          request.userId,
          parsed.data.medicationLogId,
        );

        if (!medicationLog) {
          return reply.code(404).send({ error: 'Medication log not found' });
        }
      }

      const log = await symptomService.createSymptomLog(
        request.userId,
        symptom.id,
        parsed.data,
      );

      return reply.code(201).send({
        ...log,
        symptomName: parsed.data.symptomName,
      });
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/symptoms/log/:id',
    {
      schema: {
        tags: ['symptoms'],
        summary: 'Atualizar ocorrência de sintoma',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(symptomLogUpdateSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid symptom log id',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = symptomLogUpdateSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid symptom log update',
          details: parsedBody.error.flatten(),
        });
      }

      const existingLog = await symptomService.findSymptomLogById(
        request.userId,
        parsedParams.data.id,
      );
      if (!existingLog) {
        return reply.code(404).send({ error: 'Symptom log not found' });
      }

      let symptomId: string | undefined;
      if (parsedBody.data.symptomName) {
        const effectiveSubjectId =
          parsedBody.data.subjectId ?? existingLog.subjectId ?? undefined;

        const symptom = await symptomService.findSymptomByName(
          request.userId,
          parsedBody.data.symptomName,
          effectiveSubjectId,
        );

        if (!symptom) {
          return reply.code(404).send({ error: 'Symptom not found' });
        }

        symptomId = symptom.id;
      }

      if (parsedBody.data.medicationLogId) {
        const medicationLog = await symptomService.findMedicationLogById(
          request.userId,
          parsedBody.data.medicationLogId,
        );

        if (!medicationLog) {
          return reply.code(404).send({ error: 'Medication log not found' });
        }
      }

      const log = await symptomService.updateSymptomLog(
        request.userId,
        parsedParams.data.id,
        {
          ...parsedBody.data,
          symptomId,
        },
      );

      if (!log) {
        return reply.code(404).send({ error: 'Symptom log not found' });
      }

      return reply.send(log);
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/symptoms/log/:id',
    {
      schema: {
        tags: ['symptoms'],
        summary: 'Remover ocorrência de sintoma',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const parsed = idParamsSchema.safeParse(request.params);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid symptom log id',
          details: parsed.error.flatten(),
        });
      }

      const deleted = await symptomService.deleteSymptomLog(
        request.userId,
        parsed.data.id,
      );

      if (!deleted) {
        return reply.code(404).send({ error: 'Symptom log not found' });
      }

      return reply.code(204).send();
    },
  );
};
