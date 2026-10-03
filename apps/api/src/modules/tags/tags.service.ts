import { and, desc, eq } from 'drizzle-orm';
import crypto from 'node:crypto';
import { db } from '../../db/client.js';
import { tags } from '../../db/schema.js';
import type { TagInput } from '@health-tracker/shared';

export async function listTags(userId: string) {
  return db
    .select()
    .from(tags)
    .where(eq(tags.userId, userId))
    .orderBy(desc(tags.createdAt));
}

export async function getTagById(userId: string, id: string) {
  const [tag] = await db
    .select()
    .from(tags)
    .where(and(eq(tags.id, id), eq(tags.userId, userId)))
    .limit(1);

  return tag || null;
}

export async function findTagByName(userId: string, name: string) {
  const [tag] = await db
    .select()
    .from(tags)
    .where(and(eq(tags.userId, userId), eq(tags.name, name)))
    .limit(1);

  return tag || null;
}

export async function createTag(userId: string, data: TagInput) {
  const now = new Date().toISOString();
  const [tag] = await db
    .insert(tags)
    .values({
      id: crypto.randomUUID(),
      userId,
      name: data.name.trim(),
      color: data.color.toLowerCase(),
      isSystem: data.isSystem ?? false,
      createdAt: now,
    })
    .returning();

  return tag;
}

export async function updateTag(userId: string, id: string, data: Partial<TagInput>) {
  const [updated] = await db
    .update(tags)
    .set({
      name: data.name ? data.name.trim() : undefined,
      color: data.color ? data.color.toLowerCase() : undefined,
    })
    .where(and(eq(tags.id, id), eq(tags.userId, userId)))
    .returning();

  return updated || null;
}

export async function deleteTag(userId: string, id: string) {
  const existing = await getTagById(userId, id);
  if (!existing) return null;
  if (existing.isSystem) {
    throw new Error('Tags de sistema não podem ser excluídas');
  }

  const [deleted] = await db
    .delete(tags)
    .where(and(eq(tags.id, id), eq(tags.userId, userId)))
    .returning({ id: tags.id });

  return deleted || null;
}
