import { and, desc, eq } from 'drizzle-orm';
import { unlink, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { db } from '../../db/client.js';
import { mealItems, meals } from '../../db/schema.js';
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
  const result = await db.query.meals.findMany({
    where: and(...conditions),
    orderBy: desc(meals.eatenAt),
    with: {
      items: true,
    },
  });

  if (tag) {
    const normalizedTag = tag.toLowerCase().trim();
    return result.filter((meal) =>
      meal.tags?.some((t) => t.toLowerCase() === normalizedTag),
    );
  }

  return result;
}

export async function getMeal(id: string, userId: string) {
  const current = await db.query.meals.findFirst({
    where: and(eq(meals.id, id), eq(meals.userId, userId)),
    with: {
      items: true,
    },
  });

  return current ?? null;
}

export async function createMeal(userId: string, data: any, photoPath: string | null) {
  const mealId = crypto.randomUUID();
  const eatenAt = data.eatenAt
    ? new Date(data.eatenAt).toISOString()
    : new Date().toISOString();

  return db.transaction(async (tx) => {
    const [meal] = await tx
      .insert(meals)
      .values({
        id: mealId,
        userId,
        subjectId: data.subjectId ?? null,
        category: data.category,
        description: data.description,
        tags: data.tags ?? [],
        photoPath,
        eatenAt,
      })
      .returning();

    let insertedItems: any[] = [];
    if (Array.isArray(data.items) && data.items.length > 0) {
      const itemsToInsert = data.items.map((item: any) => ({
        id: item.id ?? crypto.randomUUID(),
        mealId,
        recipeId: item.recipeId ?? null,
        userId,
        name: item.name,
        amount: item.amount,
        unit: item.unit,
      }));

      insertedItems = await tx
        .insert(mealItems)
        .values(itemsToInsert)
        .returning();
    }

    return {
      ...meal,
      items: insertedItems,
    };
  });
}

export async function updateMeal(id: string, userId: string, data: any, photoPath?: string) {
  return db.transaction(async (tx) => {
    const updateValues: Record<string, any> = {};
    if (data.category !== undefined) updateValues.category = data.category;
    if (data.description !== undefined) updateValues.description = data.description;
    if (data.tags !== undefined) updateValues.tags = data.tags;
    if (data.eatenAt !== undefined) {
      updateValues.eatenAt = new Date(data.eatenAt).toISOString();
    }
    if (photoPath !== undefined) updateValues.photoPath = photoPath;

    let updatedMeal;
    if (Object.keys(updateValues).length > 0) {
      const [m] = await tx
        .update(meals)
        .set(updateValues)
        .where(and(eq(meals.id, id), eq(meals.userId, userId)))
        .returning();
      updatedMeal = m;
    } else {
      updatedMeal = await tx.query.meals.findFirst({
        where: and(eq(meals.id, id), eq(meals.userId, userId)),
      });
    }

    if (!updatedMeal) return null;

    if (data.items !== undefined && Array.isArray(data.items)) {
      // Remove itens anteriores e insere a nova lista atualizada
      await tx.delete(mealItems).where(and(eq(mealItems.mealId, id), eq(mealItems.userId, userId)));

      if (data.items.length > 0) {
        const itemsToInsert = data.items.map((item: any) => ({
          id: item.id ?? crypto.randomUUID(),
          mealId: id,
          recipeId: item.recipeId ?? null,
          userId,
          name: item.name,
          amount: item.amount,
          unit: item.unit,
        }));

        await tx.insert(mealItems).values(itemsToInsert);
      }
    }

    const fullMeal = await tx.query.meals.findFirst({
      where: and(eq(meals.id, id), eq(meals.userId, userId)),
      with: {
        items: true,
      },
    });

    return fullMeal ?? null;
  });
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
