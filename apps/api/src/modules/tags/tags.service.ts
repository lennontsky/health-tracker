import { and, desc, eq, sql } from 'drizzle-orm';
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
  const normalizedName = name.trim().toLowerCase();
  const [tag] = await db
    .select()
    .from(tags)
    .where(and(eq(tags.userId, userId), sql`lower(trim(${tags.name})) = ${normalizedName}`))
    .limit(1);

  return tag || null;
}

export async function createTag(userId: string, data: TagInput) {
  const trimmedName = data.name.trim();
  const existing = await findTagByName(userId, trimmedName);
  if (existing) {
    throw new Error('Já existe uma tag com este nome');
  }

  const now = new Date().toISOString();
  const [tag] = await db
    .insert(tags)
    .values({
      id: crypto.randomUUID(),
      userId,
      name: trimmedName,
      color: data.color.toLowerCase(),
      emoji: data.emoji ?? null,
      isSystem: data.isSystem ?? false,
      createdAt: now,
    })
    .returning();

  return tag;
}

export async function updateTag(userId: string, id: string, data: Partial<TagInput>) {
  if (data.name !== undefined) {
    const trimmedName = data.name.trim();
    const existing = await findTagByName(userId, trimmedName);
    if (existing && existing.id !== id) {
      throw new Error('Já existe uma tag com este nome');
    }
  }

  const [updated] = await db
    .update(tags)
    .set({
      name: data.name ? data.name.trim() : undefined,
      color: data.color ? data.color.toLowerCase() : undefined,
      emoji: data.emoji !== undefined ? data.emoji : undefined,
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
