import { and, desc, eq, isNull } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { medicationLogs, symptomLogs, symptoms } from '../../db/schema.js';

export async function listSymptoms(userId: string, subjectId?: string) {
  const conditions = [eq(symptoms.userId, userId)];
  if (subjectId) {
    conditions.push(eq(symptoms.subjectId, subjectId));
  }
  return db
    .select()
    .from(symptoms)
    .where(and(...conditions))
    .orderBy(desc(symptoms.createdAt));
}

export async function findSymptomByName(
  userId: string,
  name: string,
  subjectId?: string,
  exactSubject = false,
) {
  if (subjectId) {
    const [specificSymptom] = await db
      .select({ id: symptoms.id, subjectId: symptoms.subjectId })
      .from(symptoms)
      .where(
        and(
          eq(symptoms.userId, userId),
          eq(symptoms.name, name),
          eq(symptoms.subjectId, subjectId),
        ),
      )
      .limit(1);

    if (specificSymptom || exactSubject) {
      return specificSymptom;
    }
  }

  // Busca sintoma padrão (onde subjectId é nulo)
  const [defaultSymptom] = await db
    .select({ id: symptoms.id, subjectId: symptoms.subjectId })
    .from(symptoms)
    .where(
      and(
        eq(symptoms.userId, userId),
        eq(symptoms.name, name),
        isNull(symptoms.subjectId),
      ),
    )
    .limit(1);

  return defaultSymptom;
}

export async function createSymptom(
  userId: string,
  name: string,
  subjectId?: string,
) {
  const [symptom] = await db
    .insert(symptoms)
    .values({
      id: crypto.randomUUID(),
      userId,
      subjectId: subjectId ?? null,
      name,
      createdAt: new Date().toISOString(),
    })
    .returning();
  return symptom;
}

export async function updateSymptom(userId: string, id: string, data: any) {
  const [symptom] = await db
    .update(symptoms)
    .set(data)
    .where(and(eq(symptoms.id, id), eq(symptoms.userId, userId)))
    .returning();
  return symptom;
}

export async function deleteSymptom(userId: string, id: string) {
  const [deleted] = await db
    .delete(symptoms)
    .where(and(eq(symptoms.id, id), eq(symptoms.userId, userId)))
    .returning({ id: symptoms.id });
  return deleted;
}

export async function listSymptomLogs(userId: string, subjectId?: string) {
  const conditions = [eq(symptomLogs.userId, userId)];
  if (subjectId) {
    conditions.push(eq(symptomLogs.subjectId, subjectId));
  }
  return db
    .select({
      id: symptomLogs.id,
      userId: symptomLogs.userId,
      subjectId: symptomLogs.subjectId,
      symptomId: symptomLogs.symptomId,
      symptomName: symptoms.name,
      intensity: symptomLogs.intensity,
      loggedAt: symptomLogs.loggedAt,
      medicationLogId: symptomLogs.medicationLogId,
      notes: symptomLogs.notes,
    })
    .from(symptomLogs)
    .innerJoin(
      symptoms,
      and(
        eq(symptomLogs.symptomId, symptoms.id),
        eq(symptomLogs.userId, symptoms.userId),
      ),
    )
    .where(and(...conditions))
    .orderBy(desc(symptomLogs.loggedAt));
}

export async function findMedicationLogById(userId: string, id: string) {
  const [medicationLog] = await db
    .select({ id: medicationLogs.id })
    .from(medicationLogs)
    .where(and(eq(medicationLogs.id, id), eq(medicationLogs.userId, userId)))
    .limit(1);
  return medicationLog;
}

export async function createSymptomLog(
  userId: string,
  symptomId: string,
  data: any,
) {
  const [log] = await db
    .insert(symptomLogs)
    .values({
      id: crypto.randomUUID(),
      userId,
      subjectId: data.subjectId ?? null,
      symptomId,
      intensity: data.intensity,
      loggedAt: data.loggedAt
        ? new Date(data.loggedAt).toISOString()
        : new Date().toISOString(),
      medicationLogId: data.medicationLogId ?? null,
      notes: data.notes ?? null,
    })
    .returning();
  return log;
}

export async function updateSymptomLog(userId: string, id: string, data: any) {
  const [log] = await db
    .update(symptomLogs)
    .set({
      intensity: data.intensity,
      loggedAt: data.loggedAt
        ? new Date(data.loggedAt).toISOString()
        : undefined,
      medicationLogId: data.medicationLogId,
      notes: data.notes,
      ...(data.symptomId && { symptomId: data.symptomId }),
      ...(data.subjectId !== undefined && { subjectId: data.subjectId }),
    })
    .where(and(eq(symptomLogs.id, id), eq(symptomLogs.userId, userId)))
    .returning();
  return log;
}

export async function deleteSymptomLog(userId: string, id: string) {
  const [deleted] = await db
    .delete(symptomLogs)
    .where(and(eq(symptomLogs.id, id), eq(symptomLogs.userId, userId)))
    .returning({ id: symptomLogs.id });
  return deleted;
}
