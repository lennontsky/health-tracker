import {
  medicationLogSchema,
  medicationSchema,
  type FamilyMedicationsOverviewResponse,
} from '@health-tracker/shared';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import * as medicationsService from './medications.service.js';

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const medicationUpdateSchema = medicationSchema
  .partial()
  .refine((values) => Object.keys(values).length > 0, {
    message: 'At least one medication field must be provided',
  });

const medicationLogUpdateSchema = medicationLogSchema
  .partial()
  .refine((values) => Object.keys(values).length > 0, {
    message: 'At least one medication log field must be provided',
  });

const listQuerySchema = z.object({
  subjectId: z.string().optional(),
});

const familyOverviewQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  tzOffset: z.coerce.number().int().optional(),
});

export const medicationRoutes: FastifyPluginAsync = async (app) => {
  app.get<{ Querystring: { subjectId?: string } }>(
    '/api/medications',
    {
      schema: {
        tags: ['medications'],
        summary: 'Listar medicamentos',
        querystring: toJsonSchema(listQuerySchema),
      },
    },
    async (request) => {
      const { subjectId } = request.query;
      return medicationsService.listMedications(request.userId, subjectId);
    },
  );

  app.get(
    '/api/medications/family-overview',
    {
      schema: {
        tags: ['medications'],
        summary: 'Visão familiar consolidada de medicamentos e tomadas do dia',
        querystring: toJsonSchema(familyOverviewQuerySchema),
      },
    },
    async (request, reply): Promise<FamilyMedicationsOverviewResponse | void> => {
      const parsedQuery = familyOverviewQuerySchema.safeParse(request.query);
      if (!parsedQuery.success) {
        return reply.code(400).send({
          error: 'Invalid family overview query',
          details: parsedQuery.error.flatten(),
        });
      }

      const { date, tzOffset } = parsedQuery.data;
      return medicationsService.getFamilyMedicationsOverview(
        request.userId,
        date,
        tzOffset,
      );
    },
  );

  app.post(
    '/api/medications',
    {
      schema: {
        tags: ['medications'],
        summary: 'Cadastrar medicamento',
        body: toJsonSchema(medicationSchema),
      },
    },
    async (request, reply) => {
    const parsed = medicationSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.code(400).send({
        error: 'Invalid medication',
        details: parsed.error.flatten(),
      });
    }

    const medication = await medicationsService.createMedication(
      request.userId,
      parsed.data,
    );

    return reply.code(201).send(medication);
  });

  app.patch<{ Params: { id: string } }>(
    '/api/medications/:id',
    {
      schema: {
        tags: ['medications'],
        summary: 'Atualizar medicamento',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(medicationUpdateSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid medication id',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = medicationUpdateSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid medication update',
          details: parsedBody.error.flatten(),
        });
      }

      const medication = await medicationsService.updateMedication(
        request.userId,
        parsedParams.data.id,
        parsedBody.data,
      );

      if (!medication) {
        return reply.code(404).send({ error: 'Medication not found' });
      }

      return reply.send(medication);
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/medications/:id',
    {
      schema: {
        tags: ['medications'],
        summary: 'Remover medicamento',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const parsed = idParamsSchema.safeParse(request.params);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid medication id',
          details: parsed.error.flatten(),
        });
      }

      const deleted = await medicationsService.deleteMedication(
        request.userId,
        parsed.data.id,
      );

      if (!deleted) {
        return reply.code(404).send({ error: 'Medication not found' });
      }

      return reply.code(204).send();
    },
  );

  app.get<{ Querystring: { subjectId?: string } }>(
    '/api/medications/log',
    {
      schema: {
        tags: ['medications'],
        summary: 'Listar tomadas de medicamentos',
        querystring: toJsonSchema(listQuerySchema),
      },
    },
    async (request) => {
      const { subjectId } = request.query;
      return medicationsService.listMedicationLogs(request.userId, subjectId);
    },
  );

  app.post(
    '/api/medications/log',
    {
      schema: {
        tags: ['medications'],
        summary: 'Registrar tomada de medicamento',
        body: toJsonSchema(medicationLogSchema),
      },
    },
    async (request, reply) => {
    const parsed = medicationLogSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({
        error: 'Invalid medication log',
        details: parsed.error.flatten(),
      });
    }

    const medication = await medicationsService.checkMedicationExists(
      request.userId,
      parsed.data.medicationId,
    );

    if (!medication) {
      return reply.code(404).send({ error: 'Medication not found' });
    }

    const log = await medicationsService.createMedicationLog(
      request.userId,
      parsed.data,
    );

    return reply.code(201).send(log);
  });

  app.patch<{ Params: { id: string } }>(
    '/api/medications/log/:id',
    {
      schema: {
        tags: ['medications'],
        summary: 'Atualizar tomada de medicamento',
        params: toJsonSchema(idParamsSchema),
        body: toJsonSchema(medicationLogUpdateSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid medication log id',
          details: parsedParams.error.flatten(),
        });
      }

      const parsedBody = medicationLogUpdateSchema.safeParse(request.body);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid medication log update',
          details: parsedBody.error.flatten(),
        });
      }

      if (parsedBody.data.medicationId) {
        const medication = await medicationsService.checkMedicationExists(
          request.userId,
          parsedBody.data.medicationId,
        );

        if (!medication) {
          return reply.code(404).send({ error: 'Medication not found' });
        }
      }

      const log = await medicationsService.updateMedicationLog(
        request.userId,
        parsedParams.data.id,
        parsedBody.data,
      );

      if (!log) {
        return reply.code(404).send({ error: 'Medication log not found' });
      }

      return reply.send(log);
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/medications/log/:id',
    {
      schema: {
        tags: ['medications'],
        summary: 'Remover tomada de medicamento',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const parsed = idParamsSchema.safeParse(request.params);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid medication log id',
          details: parsed.error.flatten(),
        });
      }

      const deleted = await medicationsService.deleteMedicationLog(
        request.userId,
        parsed.data.id,
      );

      if (!deleted) {
        return reply.code(404).send({ error: 'Medication log not found' });
      }

      return reply.code(204).send();
    },
  );
};
