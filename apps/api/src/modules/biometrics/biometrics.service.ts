import { and, desc, eq } from 'drizzle-orm';
import type { BiometricLog, BiometricLogInput } from '@health-tracker/shared';
import { db } from '../../db/client.js';
import { biometricLogs } from '../../db/schema.js';

export async function listBiometricLogs(
  userId: string,
  subjectId?: string,
): Promise<BiometricLog[]> {
  const conditions = [eq(biometricLogs.userId, userId)];
  if (subjectId) {
    conditions.push(eq(biometricLogs.subjectId, subjectId));
  }

  return db
    .select()
    .from(biometricLogs)
    .where(and(...conditions))
    .orderBy(desc(biometricLogs.loggedAt));
}

export async function createBiometricLog(
  userId: string,
  data: BiometricLogInput,
): Promise<BiometricLog> {
  const now = new Date().toISOString();
  const loggedAt = data.loggedAt
    ? new Date(data.loggedAt).toISOString()
    : now;

  const [created] = await db
    .insert(biometricLogs)
    .values({
      id: crypto.randomUUID(),
      userId,
      subjectId: data.subjectId ?? null,
      weight: data.weight ?? null,
      height: data.height ?? null,
      loggedAt,
      notes: data.notes ?? null,
      createdAt: now,
    })
    .returning();

  return created;
}

export async function deleteBiometricLog(userId: string, id: string) {
  const [deleted] = await db
    .delete(biometricLogs)
    .where(and(eq(biometricLogs.id, id), eq(biometricLogs.userId, userId)))
    .returning({ id: biometricLogs.id });

  return deleted;
}
