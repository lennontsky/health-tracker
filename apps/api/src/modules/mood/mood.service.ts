import { and, desc, eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { moodLogs } from '../../db/schema.js';
import { sendMoodToHumanTrack } from '../integrations/humantrack.service.js';

export async function listMoodLogs(userId: string, subjectId?: string) {
  const conditions = [eq(moodLogs.userId, userId)];
  if (subjectId) {
    conditions.push(eq(moodLogs.subjectId, subjectId));
  }
  return db.query.moodLogs.findMany({
    where: and(...conditions),
    orderBy: desc(moodLogs.loggedAt),
  });
}

export async function createMoodLog(userId: string, data: any) {
  const loggedAt = data.loggedAt
    ? new Date(data.loggedAt).toISOString()
    : new Date().toISOString();

  let sentToPsychologist = false;
  let humanTrackSyncedAt: string | null = null;
  let humanTrackSyncError: string | null = null;

  if (data.sendToPsychologist) {
    try {
      const syncResult = await sendMoodToHumanTrack(userId, {
        score: data.score,
        notes: data.notes,
        tags: data.tags,
        loggedAt,
        patientAnnotation: data.psychologistNote,
      });

      if (syncResult.success) {
        sentToPsychologist = true;
        humanTrackSyncedAt = new Date().toISOString();
      } else {
        humanTrackSyncError =
          syncResult.error || 'Falha ao sincronizar com HumanTrack';
      }
    } catch (err: any) {
      humanTrackSyncError =
        err?.message || 'Erro inesperado na sincronização com HumanTrack';
    }
  }

  const [moodLog] = await db
    .insert(moodLogs)
    .values({
      id: crypto.randomUUID(),
      userId,
      subjectId: data.subjectId ?? null,
      score: data.score,
      label: data.label ?? null,
      tags: data.tags ?? [],
      notes: data.notes ?? null,
      loggedAt,
      sentToPsychologist,
      humanTrackSyncedAt,
      psychologistNote: data.psychologistNote ?? null,
    })
    .returning();

  return {
    ...moodLog,
    humanTrackSyncError: humanTrackSyncError ?? undefined,
  };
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
      psychologistNote: data.psychologistNote,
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
