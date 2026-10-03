import { and, desc, eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { sleepLogs } from '../../db/schema.js';

export async function listSleepLogs(userId: string, subjectId?: string) {
  const conditions = [eq(sleepLogs.userId, userId)];
  if (subjectId) {
    conditions.push(eq(sleepLogs.subjectId, subjectId));
  }
  return db
    .select()
    .from(sleepLogs)
    .where(and(...conditions))
    .orderBy(desc(sleepLogs.startTime));
}

export async function createSleepLog(userId: string, data: any) {
  const [sleepLog] = await db
    .insert(sleepLogs)
    .values({
      id: crypto.randomUUID(),
      userId,
      startTime: new Date(data.startTime).toISOString(),
      endTime: new Date(data.endTime).toISOString(),
      quality: data.quality,
      notes: data.notes ?? null,
    })
    .returning();
  return sleepLog;
}

export async function getSleepLogById(userId: string, id: string) {
  const [current] = await db
    .select()
    .from(sleepLogs)
    .where(
      and(
        eq(sleepLogs.id, id),
        eq(sleepLogs.userId, userId)
      )
    )
    .limit(1);
  return current;
}

export async function updateSleepLog(userId: string, id: string, data: any) {
  const [sleepLog] = await db
    .update(sleepLogs)
    .set({
      startTime: data.startTime,
      endTime: data.endTime,
      quality: data.quality,
      notes: data.notes,
    })
    .where(
      and(
        eq(sleepLogs.id, id),
        eq(sleepLogs.userId, userId)
      )
    )
    .returning();
  return sleepLog;
}

export async function deleteSleepLog(userId: string, id: string) {
  const [deleted] = await db
    .delete(sleepLogs)
    .where(
      and(
        eq(sleepLogs.id, id),
        eq(sleepLogs.userId, userId)
      )
    )
    .returning({ id: sleepLogs.id });
  return deleted;
}
