import { and, desc, eq } from 'drizzle-orm';
import { unlink, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { db } from '../../db/client.js';
import { meals } from '../../db/schema.js';
import { getUploadsDir, ensureUploadsDir } from '../../lib/uploads.js';

export const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export type PhotoData = { buffer: Buffer; filename: string; mimetype: string };

export async function savePhoto(photo: PhotoData) {
  if (!ALLOWED_MIME_TYPES.has(photo.mimetype)) {
    return null;
  }

  const mealUploadsDir = await ensureUploadsDir('meals');
  const extension = extname(photo.filename) || '.jpg';
  const fileName = `${crypto.randomUUID()}${extension}`;
  const filePath = join(mealUploadsDir, fileName);

  await writeFile(filePath, photo.buffer);

  return `/uploads/meals/${fileName}`;
}

export async function deletePhotoFile(photoPath: string | null) {
  if (!photoPath) return;

  const mealUploadsDir = getUploadsDir('meals');
  const fileName = photoPath.replace('/uploads/meals/', '');
  const filePath = join(mealUploadsDir, fileName);

  try {
    await unlink(filePath);
  } catch {
    // Arquivo já pode não existir; ignoramos silenciosamente.
  }
}

export async function listMeals(userId: string, subjectId?: string, tag?: string) {
  const conditions = [eq(meals.userId, userId)];
  if (subjectId) {
    conditions.push(eq(meals.subjectId, subjectId));
  }
  const result = await db
    .select()
    .from(meals)
    .where(and(...conditions))
    .orderBy(desc(meals.eatenAt));

  if (tag) {
    const normalizedTag = tag.toLowerCase().trim();
    return result.filter((meal) =>
      meal.tags?.some((t) => t.toLowerCase() === normalizedTag),
    );
  }

  return result;
}

export async function getMeal(id: string, userId: string) {
  const [current] = await db
    .select()
    .from(meals)
    .where(
      and(
        eq(meals.id, id),
        eq(meals.userId, userId),
      ),
    )
    .limit(1);
  return current;
}

export async function createMeal(userId: string, data: any, photoPath: string | null) {
  const [meal] = await db
    .insert(meals)
    .values({
      id: crypto.randomUUID(),
      userId,
      category: data.category,
      description: data.description,
      tags: data.tags ?? [],
      photoPath,
      eatenAt: data.eatenAt
        ? new Date(data.eatenAt).toISOString()
        : new Date().toISOString(),
    })
    .returning();
  return meal;
}

export async function updateMeal(id: string, userId: string, data: any, photoPath?: string) {
  const updateData: Record<string, any> = {
    photoPath,
  };

  if (data.category !== undefined) updateData.category = data.category;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.tags !== undefined) updateData.tags = data.tags;
  if (data.eatenAt !== undefined) {
    updateData.eatenAt = new Date(data.eatenAt).toISOString();
  }

  const [meal] = await db
    .update(meals)
    .set(updateData)
    .where(
      and(
        eq(meals.id, id),
        eq(meals.userId, userId),
      ),
    )
    .returning();
  return meal;
}

export async function deleteMeal(id: string, userId: string) {
  const [deleted] = await db
    .delete(meals)
    .where(
      and(
        eq(meals.id, id),
        eq(meals.userId, userId),
      ),
    )
    .returning();

  if (deleted) {
    await deletePhotoFile(deleted.photoPath);
  }

  return deleted;
}
