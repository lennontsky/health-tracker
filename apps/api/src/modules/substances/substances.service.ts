import { randomUUID } from 'crypto';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { substanceLogs } from '../../db/schema.js';

export async function listSubstanceLogs(userId: string, subjectId?: string) {
  const conditions = [eq(substanceLogs.userId, userId)];
  if (subjectId) {
    conditions.push(eq(substanceLogs.subjectId, subjectId));
  }
  const logs = await db
    .select()
    .from(substanceLogs)
    .where(and(...conditions))
    .orderBy(desc(substanceLogs.loggedAt));
  return logs;
}

export async function createSubstanceLog(userId: string, data: any) {
  const id = randomUUID();
  const now = new Date().toISOString();

  await db.insert(substanceLogs).values({
    id,
    userId,
    name: data.name,
    amount: data.amount,
    unit: data.unit,
    consumptionMethod: data.consumptionMethod ?? null,
    effects: data.effects,
    loggedAt: data.loggedAt ?? now,
    notes: data.notes ?? null,
    createdAt: now,
  });

  const [newLog] = await db
    .select()
    .from(substanceLogs)
    .where(eq(substanceLogs.id, id));

  return newLog;
}

export async function updateSubstanceLog(userId: string, id: string, data: any) {
  const updates: Record<string, any> = {};
  if (data.name !== undefined) updates.name = data.name;
  if (data.amount !== undefined) updates.amount = data.amount;
  if (data.unit !== undefined) updates.unit = data.unit;
  if (data.consumptionMethod !== undefined) updates.consumptionMethod = data.consumptionMethod;
  if (data.effects !== undefined) updates.effects = data.effects;
  if (data.loggedAt !== undefined) updates.loggedAt = data.loggedAt;
  if (data.notes !== undefined) updates.notes = data.notes;

  const [updatedLog] = await db
    .update(substanceLogs)
    .set(updates)
    .where(and(eq(substanceLogs.id, id), eq(substanceLogs.userId, userId)))
    .returning();

  return updatedLog || null;
}

export async function deleteSubstanceLog(userId: string, id: string) {
  const deleted = await db
    .delete(substanceLogs)
    .where(and(eq(substanceLogs.id, id), eq(substanceLogs.userId, userId)))
    .returning({ id: substanceLogs.id });

  return deleted.length > 0;
}
