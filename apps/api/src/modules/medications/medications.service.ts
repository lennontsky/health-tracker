import { and, desc, eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { medicationLogs, medications } from '../../db/schema.js';

export async function listMedications(userId: string) {
  return db
    .select()
    .from(medications)
    .where(eq(medications.userId, userId))
    .orderBy(desc(medications.createdAt));
}

export async function createMedication(userId: string, data: any) {
  const [medication] = await db
    .insert(medications)
    .values({
      id: crypto.randomUUID(),
      userId,
      ...data,
      createdAt: new Date().toISOString(),
    })
    .returning();
  return medication;
}

export async function updateMedication(userId: string, id: string, data: any) {
  const [medication] = await db
    .update(medications)
    .set(data)
    .where(
      and(
        eq(medications.id, id),
        eq(medications.userId, userId),
      ),
    )
    .returning();
  return medication;
}

export async function deleteMedication(userId: string, id: string) {
  const [deleted] = await db
    .delete(medications)
    .where(
      and(
        eq(medications.id, id),
        eq(medications.userId, userId),
      ),
    )
    .returning({ id: medications.id });
  return deleted;
}

export async function listMedicationLogs(userId: string) {
  return db
    .select()
    .from(medicationLogs)
    .where(eq(medicationLogs.userId, userId))
    .orderBy(desc(medicationLogs.takenAt));
}

export async function checkMedicationExists(userId: string, medicationId: string) {
  const [medication] = await db
    .select({ id: medications.id })
    .from(medications)
    .where(
      and(
        eq(medications.id, medicationId),
        eq(medications.userId, userId),
      ),
    )
    .limit(1);
  return medication;
}

export async function createMedicationLog(userId: string, data: any) {
  const [log] = await db
    .insert(medicationLogs)
    .values({
      id: crypto.randomUUID(),
      userId,
      medicationId: data.medicationId,
      takenAt: data.takenAt
        ? new Date(data.takenAt).toISOString()
        : new Date().toISOString(),
      notes: data.notes ?? null,
    })
    .returning();
  return log;
}

export async function updateMedicationLog(userId: string, id: string, data: any) {
  const [log] = await db
    .update(medicationLogs)
    .set({
      ...data,
      takenAt: data.takenAt
        ? new Date(data.takenAt).toISOString()
        : undefined,
    })
    .where(
      and(
        eq(medicationLogs.id, id),
        eq(medicationLogs.userId, userId),
      ),
    )
    .returning();
  return log;
}

export async function deleteMedicationLog(userId: string, id: string) {
  const [deleted] = await db
    .delete(medicationLogs)
    .where(
      and(
        eq(medicationLogs.id, id),
        eq(medicationLogs.userId, userId),
      ),
    )
    .returning({ id: medicationLogs.id });
  return deleted;
}
