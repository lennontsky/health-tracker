import { mealSchema } from '@health-tracker/shared';
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { toJsonSchema } from '../../lib/swagger-schema.js';
import * as mealsService from './meals.service.js';

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const mealUpdateSchema = mealSchema
  .partial()
  .refine((values) => Object.keys(values).length > 0, {
    message: 'At least one meal field must be provided',
  });

type ParsedMultipart = {
  fields: Record<string, any>;
  photo?: mealsService.PhotoData;
};

async function parseMultipartRequest(
  request: FastifyRequest,
): Promise<ParsedMultipart> {
  const fields: Record<string, any> = {};
  let photo: ParsedMultipart['photo'];

  for await (const part of request.parts()) {
    if (part.type === 'file') {
      const buffer = await part.toBuffer();
      photo = {
        buffer,
        filename: part.filename,
        mimetype: part.mimetype,
      };
    } else {
      const strVal = part.value as string;
      if (part.fieldname === 'tags') {
        try {
          fields.tags = JSON.parse(strVal);
        } catch {
          fields.tags = strVal.split(',').map((t) => t.trim()).filter(Boolean);
        }
      } else if (part.fieldname === 'items') {
        try {
          fields.items = JSON.parse(strVal);
        } catch {
          fields.items = strVal;
        }
      } else {
        fields[part.fieldname] = strVal;
      }
    }
  }

  return { fields, photo };
}

const listMealsQuerySchema = z.object({
  subjectId: z.string().optional(),
  tag: z.string().optional(),
});

export const mealRoutes: FastifyPluginAsync = async (app) => {
  app.get<{ Querystring: { subjectId?: string; tag?: string } }>(
    '/api/meals',
    {
      schema: {
        tags: ['meals'],
        summary: 'Listar refeições',
        querystring: toJsonSchema(listMealsQuerySchema),
      },
    },
    async (request) => {
      const { subjectId, tag } = request.query;
      return mealsService.listMeals(request.userId, subjectId, tag);
    },
  );

  app.post(
    '/api/meals',
    {
      schema: {
        tags: ['meals'],
        summary: 'Registrar refeição (multipart, campo de arquivo "photo")',
        consumes: ['multipart/form-data'],
      },
    },
    async (request, reply) => {
      if (!request.isMultipart()) {
        return reply.code(400).send({
          error: 'Request must be multipart/form-data',
        });
      }

      const { fields, photo } = await parseMultipartRequest(request);

      const parsed = mealSchema.safeParse(fields);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid meal',
          details: parsed.error.flatten(),
        });
      }

      let photoPath: string | null = null;
      if (photo) {
        photoPath = await mealsService.savePhoto(photo);
        if (!photoPath) {
          return reply.code(400).send({
            error: 'Invalid photo file type',
            details: {
              allowed: Array.from(mealsService.ALLOWED_MIME_TYPES),
              received: photo.mimetype,
            },
          });
        }
      }

      const meal = await mealsService.createMeal(request.userId, parsed.data, photoPath);
      return reply.code(201).send(meal);
    },
  );

  app.patch<{ Params: { id: string } }>(
    '/api/meals/:id',
    {
      schema: {
        tags: ['meals'],
        summary:
          'Atualizar refeição (multipart opcional para substituir a foto)',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const parsedParams = idParamsSchema.safeParse(request.params);
      if (!parsedParams.success) {
        return reply.code(400).send({
          error: 'Invalid meal id',
          details: parsedParams.error.flatten(),
        });
      }

      const current = await mealsService.getMeal(parsedParams.data.id, request.userId);

      if (!current) {
        return reply.code(404).send({ error: 'Meal not found' });
      }

      let fields: Record<string, any> = {};
      let photo: ParsedMultipart['photo'];

      if (request.isMultipart()) {
        const parsedMultipart = await parseMultipartRequest(request);
        fields = parsedMultipart.fields;
        photo = parsedMultipart.photo;
      } else {
        const body = (request.body as Record<string, any>) ?? {};
        fields = { ...body };
        if (typeof fields.items === 'string') {
          try {
            fields.items = JSON.parse(fields.items);
          } catch {
            // mantém original
          }
        }
      }

      const parsedBody = mealUpdateSchema.safeParse(fields);
      if (!parsedBody.success) {
        return reply.code(400).send({
          error: 'Invalid meal update',
          details: parsedBody.error.flatten(),
        });
      }

      let photoPath: string | undefined;
      if (photo) {
        const savedPath = await mealsService.savePhoto(photo);
        if (!savedPath) {
          return reply.code(400).send({
            error: 'Invalid photo file type',
            details: {
              allowed: Array.from(mealsService.ALLOWED_MIME_TYPES),
              received: photo.mimetype,
            },
          });
        }
        await mealsService.deletePhotoFile(current.photoPath);
        photoPath = savedPath;
      }

      const meal = await mealsService.updateMeal(parsedParams.data.id, request.userId, parsedBody.data, photoPath);

      return reply.send(meal);
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/meals/:id',
    {
      schema: {
        tags: ['meals'],
        summary: 'Remover refeição',
        params: toJsonSchema(idParamsSchema),
      },
    },
    async (request, reply) => {
      const parsed = idParamsSchema.safeParse(request.params);
      if (!parsed.success) {
        return reply.code(400).send({
          error: 'Invalid meal id',
          details: parsed.error.flatten(),
        });
      }

      const deleted = await mealsService.deleteMeal(parsed.data.id, request.userId);

      if (!deleted) {
        return reply.code(404).send({ error: 'Meal not found' });
      }

      return reply.code(204).send();
    },
  );
};
