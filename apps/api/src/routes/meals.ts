import { mealSchema } from '@health-tracker/shared';
import { and, desc, eq } from 'drizzle-orm';
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { unlink, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { db } from '../db/client.js';
import { meals } from '../db/schema.js';
import { toJsonSchema } from '../lib/swagger-schema.js';

const idParamsSchema = z.object({
  id: z.string().uuid(),
});

const mealUpdateSchema = mealSchema
  .partial()
  .refine((values) => Object.keys(values).length > 0, {
    message: 'At least one meal field must be provided',
  });

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const mealUploadsDir = fileURLToPath(
  new URL('../../data/uploads/meals', import.meta.url),
);

type ParsedMultipart = {
  fields: Record<string, string>;
  photo?: { buffer: Buffer; filename: string; mimetype: string };
};

async function parseMultipartRequest(
  request: FastifyRequest,
): Promise<ParsedMultipart> {
  const fields: Record<string, string> = {};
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
      fields[part.fieldname] = part.value as string;
    }
  }

  return { fields, photo };
}

async function savePhoto(photo: NonNullable<ParsedMultipart['photo']>) {
  if (!ALLOWED_MIME_TYPES.has(photo.mimetype)) {
    return null;
  }

  const extension = extname(photo.filename) || '.jpg';
  const fileName = `${crypto.randomUUID()}${extension}`;
  const filePath = join(mealUploadsDir, fileName);

  await writeFile(filePath, photo.buffer);

  return `/uploads/meals/${fileName}`;
}

async function deletePhotoFile(photoPath: string | null) {
  if (!photoPath) return;

  const fileName = photoPath.replace('/uploads/meals/', '');
  const filePath = join(mealUploadsDir, fileName);

  try {
    await unlink(filePath);
  } catch {
    // Arquivo já pode não existir; ignoramos silenciosamente.
  }
}

export const mealRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/meals',
    { schema: { tags: ['meals'], summary: 'Listar refeições' } },
    async (request) => {
      return db
        .select()
        .from(meals)
        .where(eq(meals.userId, request.userId))
        .orderBy(desc(meals.eatenAt));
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
        photoPath = await savePhoto(photo);
        if (!photoPath) {
          return reply.code(400).send({
            error: 'Invalid photo file type',
            details: {
              allowed: Array.from(ALLOWED_MIME_TYPES),
              received: photo.mimetype,
            },
          });
        }
      }

      const [meal] = await db
        .insert(meals)
        .values({
          id: crypto.randomUUID(),
          userId: request.userId,
          category: parsed.data.category,
          description: parsed.data.description,
          photoPath,
          eatenAt: parsed.data.eatenAt
            ? new Date(parsed.data.eatenAt).toISOString()
            : new Date().toISOString(),
        })
        .returning();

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

      const [current] = await db
        .select()
        .from(meals)
        .where(
          and(
            eq(meals.id, parsedParams.data.id),
            eq(meals.userId, request.userId),
          ),
        )
        .limit(1);

      if (!current) {
        return reply.code(404).send({ error: 'Meal not found' });
      }

      let fields: Record<string, string> = {};
      let photo: ParsedMultipart['photo'];

      if (request.isMultipart()) {
        const parsedMultipart = await parseMultipartRequest(request);
        fields = parsedMultipart.fields;
        photo = parsedMultipart.photo;
      } else {
        fields = (request.body as Record<string, string>) ?? {};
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
        const savedPath = await savePhoto(photo);
        if (!savedPath) {
          return reply.code(400).send({
            error: 'Invalid photo file type',
            details: {
              allowed: Array.from(ALLOWED_MIME_TYPES),
              received: photo.mimetype,
            },
          });
        }
        await deletePhotoFile(current.photoPath);
        photoPath = savedPath;
      }

      const [meal] = await db
        .update(meals)
        .set({
          category: parsedBody.data.category,
          description: parsedBody.data.description,
          eatenAt: parsedBody.data.eatenAt
            ? new Date(parsedBody.data.eatenAt).toISOString()
            : undefined,
          photoPath,
        })
        .where(
          and(
            eq(meals.id, parsedParams.data.id),
            eq(meals.userId, request.userId),
          ),
        )
        .returning();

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

      const [deleted] = await db
        .delete(meals)
        .where(
          and(
            eq(meals.id, parsed.data.id),
            eq(meals.userId, request.userId),
          ),
        )
        .returning();

      if (!deleted) {
        return reply.code(404).send({ error: 'Meal not found' });
      }

      await deletePhotoFile(deleted.photoPath);

      return reply.code(204).send();
    },
  );
};
