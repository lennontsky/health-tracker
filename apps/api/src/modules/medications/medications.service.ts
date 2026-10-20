import { and, asc, between, desc, eq, inArray, isNull, or } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { medicationLogs, medications } from '../../db/schema.js';
import type {
  FamilyMedicationsOverviewResponse,
  FamilyMemberMedicationItem,
  FamilyMemberMedicationStatus,
} from '@health-tracker/shared';
import { resolveDayBounds } from '../../lib/date-utils.js';
import { getFamilyDirectory } from '../family/family.service.js';

export async function listMedications(userId: string, subjectId?: string) {
  const conditions = [eq(medications.userId, userId)];
  if (subjectId === 'all') {
    // Retorna todos os medicamentos do tenant sem filtro de subject
  } else {
    const targetSubjectId = subjectId || userId;
    conditions.push(
      targetSubjectId === userId
        ? or(eq(medications.subjectId, targetSubjectId), isNull(medications.subjectId))!
        : eq(medications.subjectId, targetSubjectId),
    );
  }
  return db
    .select()
    .from(medications)
    .where(and(...conditions))
    .orderBy(desc(medications.createdAt));
}

export async function createMedication(userId: string, data: any) {
  const [medication] = await db
    .insert(medications)
    .values({
      id: crypto.randomUUID(),
      userId,
      ...data,
      subjectId: data.subjectId || userId,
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

  if (data.subjectId && medication) {
    await db
      .update(medicationLogs)
      .set({ subjectId: data.subjectId })
      .where(
        and(
          eq(medicationLogs.userId, userId),
          eq(medicationLogs.medicationId, id),
        ),
      );
  }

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

export async function listMedicationLogs(userId: string, subjectId?: string) {
  const conditions = [eq(medicationLogs.userId, userId)];
  if (subjectId === 'all') {
    // Retorna todos os logs do tenant sem filtro de subject
  } else {
    const targetSubjectId = subjectId || userId;
    conditions.push(
      targetSubjectId === userId
        ? or(eq(medicationLogs.subjectId, targetSubjectId), isNull(medicationLogs.subjectId))!
        : eq(medicationLogs.subjectId, targetSubjectId),
    );
  }
  return db
    .select()
    .from(medicationLogs)
    .where(and(...conditions))
    .orderBy(desc(medicationLogs.takenAt));
}

export async function checkMedicationExists(userId: string, medicationId: string) {
  const [medication] = await db
    .select({ id: medications.id, subjectId: medications.subjectId })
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
  let logSubjectId = data.subjectId;
  if (!logSubjectId && data.medicationId) {
    const medication = await checkMedicationExists(userId, data.medicationId);
    logSubjectId = medication?.subjectId;
  }

  const [log] = await db
    .insert(medicationLogs)
    .values({
      id: crypto.randomUUID(),
      userId,
      medicationId: data.medicationId,
      subjectId: logSubjectId || userId,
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

export async function getFamilyMedicationsOverview(
  userId: string,
  dateStr?: string,
  tzOffset = 0,
): Promise<FamilyMedicationsOverviewResponse> {
  const { startISO, endISO, date: resolvedDate } = resolveDayBounds(dateStr, tzOffset);
  const { currentUser, familyUsers, familyDeps, subjectMap } = await getFamilyDirectory(userId);

  const familyUserIds = familyUsers.map((u) => u.id);
  const familySubjectIds = Array.from(subjectMap.keys());

  if (familyUserIds.length === 0 && familySubjectIds.length === 0) {
    return { date: resolvedDate, members: [] };
  }

  const medCondition = or(
    familyUserIds.length > 0 ? inArray(medications.userId, familyUserIds) : undefined,
    familySubjectIds.length > 0 ? inArray(medications.subjectId, familySubjectIds) : undefined,
  );

  const familyMeds = await db
    .select()
    .from(medications)
    .where(medCondition)
    .orderBy(asc(medications.scheduledTime));

  const logCondition = and(
    or(
      familyUserIds.length > 0 ? inArray(medicationLogs.userId, familyUserIds) : undefined,
      familySubjectIds.length > 0 ? inArray(medicationLogs.subjectId, familySubjectIds) : undefined,
    ),
    between(medicationLogs.takenAt, startISO, endISO),
  );

  const todayLogs = await db
    .select({
      medicationId: medicationLogs.medicationId,
    })
    .from(medicationLogs)
    .where(logCondition);

  const dosesTakenByMedId = todayLogs.reduce((acc, log) => {
    acc[log.medicationId] = (acc[log.medicationId] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const orderedSubjects: Array<{ id: string; name: string; type: 'member' | 'child' | 'pet' }> = [];
  if (currentUser) {
    orderedSubjects.push({
      id: currentUser.id,
      name: currentUser.name || 'Eu',
      type: 'member',
    });
  }
  for (const u of familyUsers) {
    if (!currentUser || u.id !== currentUser.id) {
      orderedSubjects.push({
        id: u.id,
        name: u.name || 'Membro',
        type: 'member',
      });
    }
  }
  for (const d of familyDeps) {
    orderedSubjects.push({
      id: d.id,
      name: d.name,
      type: d.type as 'child' | 'pet',
    });
  }

  const members: FamilyMemberMedicationStatus[] = orderedSubjects.map((subject) => {
    const subjectMeds = familyMeds.filter((med) => {
      const sId =
        (med.subjectId && subjectMap.has(med.subjectId) && med.subjectId) ||
        (med.userId && subjectMap.has(med.userId) && med.userId) ||
        med.subjectId ||
        med.userId;
      return sId === subject.id;
    });

    const medicationItems: FamilyMemberMedicationItem[] = subjectMeds.map((med) => {
      const dosesTaken = dosesTakenByMedId[med.id] || 0;
      return {
        id: med.id,
        name: med.name,
        dosage: med.dosage,
        scheduledTime: med.scheduledTime,
        dosesPerDay: med.dosesPerDay,
        dosesTaken,
        isCompleted: dosesTaken >= med.dosesPerDay,
        isAsNeeded: Boolean(med.isAsNeeded),
      };
    });

    const routineMeds = medicationItems.filter((m) => !m.isAsNeeded);
    const totalDosesExpected = routineMeds.reduce((acc, m) => acc + m.dosesPerDay, 0);
    const totalDosesTaken = routineMeds.reduce((acc, m) => acc + m.dosesTaken, 0);
    const allCompleted = routineMeds.length === 0 ? true : routineMeds.every((m) => m.isCompleted);

    return {
      subjectId: subject.id,
      subjectName: subject.name,
      subjectType: subject.type,
      totalDosesExpected,
      totalDosesTaken,
      allCompleted,
      medications: medicationItems,
    };
  });

  return {
    date: resolvedDate,
    members,
  };
}
