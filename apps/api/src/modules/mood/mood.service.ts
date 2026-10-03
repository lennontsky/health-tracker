import { and, desc, eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { moodLogs } from '../../db/schema.js';

export async function listMoodLogs(userId: string, subjectId?: string) {
  const conditions = [eq(moodLogs.userId, userId)];
  if (subjectId) {
    conditions.push(eq(moodLogs.subjectId, subjectId));
  }
  return db.query.moodLogs.findMany({
    where: and(...conditions),
    orderBy: desc(moodLogs.loggedAt)
  });
}

export async function createMoodLog(userId: string, data: any) {
  const loggedAt = data.loggedAt
    ? new Date(data.loggedAt).toISOString()
    : new Date().toISOString();

  const [moodLog] = await db
    .insert(moodLogs)
    .values({
      id: crypto.randomUUID(),
      userId,
      score: data.score,
      label: data.label ?? null,
      tags: data.tags,
      notes: data.notes ?? null,
      loggedAt,
    })
    .returning();

  return moodLog;
}

export async function updateMoodLog(id: string, userId: string, data: any) {
  const [updated] = await db
    .update(moodLogs)
    .set({
      score: data.score,
      label: data.label,
      tags: data.tags,
      notes: data.notes,
      loggedAt: data.loggedAt
        ? new Date(data.loggedAt).toISOString()
        : undefined,
    })
    .where(and(eq(moodLogs.id, id), eq(moodLogs.userId, userId)))
    .returning();

  return updated;
}

export async function deleteMoodLog(id: string, userId: string) {
  const [deleted] = await db
    .delete(moodLogs)
    .where(and(eq(moodLogs.id, id), eq(moodLogs.userId, userId)))
    .returning({ id: moodLogs.id });

  return deleted;
}
