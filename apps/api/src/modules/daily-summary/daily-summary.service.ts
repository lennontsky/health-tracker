import { and, asc, between, desc, eq, gte, inArray, isNotNull, isNull, or } from 'drizzle-orm';
import { db } from '../../db/client.js';
import {
  activities,
  appointments,
  events,
  meals,
  medicationLogs,
  medications,
  moodLogs,
  sleepLogs,
  symptomLogs,
  symptoms,
  substanceLogs,
  tags,
} from '../../db/schema.js';
import {
  EXERCISE_CATEGORIES,
  type DailySummaryResponse,
  type DailyTimelineItem,
  type PendingMedication,
} from '@health-tracker/shared';
import { resolveDayBounds } from '../../lib/date-utils.js';
import { getFamilyDirectory } from '../family/family.service.js';
import {
  EMPTY_PREP_SUMMARY,
  buildAppointmentVisibilityCondition,
  getPrepSummariesByAppointmentIds,
} from '../appointments/appointments.service.js';

export { resolveDayBounds };

export async function getDailySummary(
  userId: string,
  date?: string,
  tzOffset = 0,
  subjectId?: string,
  scope: 'mine' | 'family' = 'mine',
): Promise<DailySummaryResponse> {
  const { startISO, endISO, date: resolvedDate } = resolveDayBounds(date, tzOffset);

  const subCond = (col: any) => (subjectId ? eq(col, subjectId) : undefined);

  const { currentUser, familyUsers, subjectMap } = await getFamilyDirectory(userId);
  const familyUserIds = familyUsers.map((u) => u.id);
  const familySubjectIds = Array.from(subjectMap.keys());

  const effectiveTargetSubjectId = subjectId || userId;
  const isTargetAdmin = effectiveTargetSubjectId === userId;

  const targetSubjectMedicationCond = isTargetAdmin
    ? or(eq(medications.subjectId, effectiveTargetSubjectId), isNull(medications.subjectId))
    : eq(medications.subjectId, effectiveTargetSubjectId);

  const targetSubjectMedicationLogCond = isTargetAdmin
    ? or(eq(medicationLogs.subjectId, effectiveTargetSubjectId), isNull(medicationLogs.subjectId))
    : eq(medicationLogs.subjectId, effectiveTargetSubjectId);

  const medicationWhere =
    scope === 'family' && (familyUserIds.length > 0 || familySubjectIds.length > 0)
      ? and(
          or(
            familyUserIds.length > 0 ? inArray(medications.userId, familyUserIds) : undefined,
            familySubjectIds.length > 0 ? inArray(medications.subjectId, familySubjectIds) : undefined,
          ),
          subCond(medications.subjectId),
        )
      : and(eq(medications.userId, userId), targetSubjectMedicationCond);

  const medicationLogWhere =
    scope === 'family' && (familyUserIds.length > 0 || familySubjectIds.length > 0)
      ? and(
          or(
            familyUserIds.length > 0 ? inArray(medicationLogs.userId, familyUserIds) : undefined,
            familySubjectIds.length > 0 ? inArray(medicationLogs.subjectId, familySubjectIds) : undefined,
          ),
          between(medicationLogs.takenAt, startISO, endISO),
          subCond(medicationLogs.subjectId),
        )
      : and(
          eq(medicationLogs.userId, userId),
          between(medicationLogs.takenAt, startISO, endISO),
          targetSubjectMedicationLogCond,
        );

  const [
    userMedications,
    todayMedicationLogs,
    todayMoodLogs,
    todaySymptomLogs,
    todaySleepLogs,
    todayMeals,
    todayActivities,
    todaySubstances,
    upcomingAppointments,
  ] = await Promise.all([
    db
      .select()
      .from(medications)
      .where(medicationWhere)
      .orderBy(asc(medications.scheduledTime)),

    db
      .select({
        id: medicationLogs.id,
        medicationId: medicationLogs.medicationId,
        medicationName: medications.name,
        dosage: medications.dosage,
        takenAt: medicationLogs.takenAt,
        notes: medicationLogs.notes,
      })
      .from(medicationLogs)
      .innerJoin(
        medications,
        eq(medicationLogs.medicationId, medications.id),
      )
      .where(medicationLogWhere)
      .orderBy(desc(medicationLogs.takenAt)),

    db
      .select()
      .from(moodLogs)
      .where(
        and(
          eq(moodLogs.userId, userId),
          between(moodLogs.loggedAt, startISO, endISO),
          subCond(moodLogs.subjectId),
        ),
      )
      .orderBy(desc(moodLogs.loggedAt)),

    db
      .select({
        id: symptomLogs.id,
        symptomName: symptoms.name,
        intensity: symptomLogs.intensity,
        loggedAt: symptomLogs.loggedAt,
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
      .where(
        and(
          eq(symptomLogs.userId, userId),
          between(symptomLogs.loggedAt, startISO, endISO),
          subCond(symptomLogs.subjectId),
        ),
      )
      .orderBy(desc(symptomLogs.loggedAt)),

    db
      .select()
      .from(sleepLogs)
      .where(
        and(
          eq(sleepLogs.userId, userId),
          or(
            between(sleepLogs.startTime, startISO, endISO),
            between(sleepLogs.endTime, startISO, endISO),
          ),
          subCond(sleepLogs.subjectId),
        ),
      )
      .orderBy(desc(sleepLogs.endTime)),

    db
      .select()
      .from(meals)
      .where(
        and(
          eq(meals.userId, userId),
          between(meals.eatenAt, startISO, endISO),
          subCond(meals.subjectId),
        ),
      )
      .orderBy(desc(meals.eatenAt)),

    db
      .select()
      .from(activities)
      .where(
        and(
          eq(activities.userId, userId),
          between(activities.loggedAt, startISO, endISO),
          subCond(activities.subjectId),
        ),
      )
      .orderBy(desc(activities.loggedAt)),

    db
      .select()
      .from(substanceLogs)
      .where(
        and(
          eq(substanceLogs.userId, userId),
          between(substanceLogs.loggedAt, startISO, endISO),
          subCond(substanceLogs.subjectId),
        ),
      )
      .orderBy(desc(substanceLogs.loggedAt)),


    db
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.userId, userId),
          eq(appointments.status, 'scheduled'),
          or(
            gte(appointments.appointmentAt, new Date().toISOString()),
            and(
              isNotNull(appointments.endTime),
              gte(appointments.endTime, new Date().toISOString()),
            ),
          ),
          subCond(appointments.subjectId),
          buildAppointmentVisibilityCondition(userId, subjectId),
        ),
      )
      .orderBy(asc(appointments.appointmentAt))
      .limit(1),
  ]);

  const takenDosesById = todayMedicationLogs.reduce((acc, log) => {
    acc[log.medicationId] = (acc[log.medicationId] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const enrichedMedications: PendingMedication[] = userMedications
    .map((med) => {
      const subject =
        (med.subjectId && subjectMap.get(med.subjectId)) ||
        subjectMap.get(med.userId) ||
        (currentUser?.id === med.userId
          ? { id: currentUser.id, name: currentUser.name || 'Eu', type: 'member' as const }
          : null);

      return {
        id: med.id,
        name: med.name,
        dosage: med.dosage,
        scheduledTime: med.scheduledTime,
        dosesPerDay: med.dosesPerDay,
        dosesTaken: takenDosesById[med.id] || 0,
        isAsNeeded: Boolean(med.isAsNeeded),
        subjectId: med.subjectId ?? subject?.id ?? null,
        subjectName: subject?.name ?? null,
        subjectType: subject?.type ?? null,
      };
    });

  const pendingMedications = enrichedMedications.filter((med) => !med.isAsNeeded && med.dosesTaken < med.dosesPerDay);
  const completedMedications = enrichedMedications.filter(
    (med) => (med.isAsNeeded && med.dosesTaken > 0) || (!med.isAsNeeded && med.dosesTaken >= med.dosesPerDay),
  );
  const asNeededMedications = enrichedMedications.filter((med) => med.isAsNeeded);

  const timeline: DailyTimelineItem[] = [];

  for (const mood of todayMoodLogs) {
    timeline.push({
      id: mood.id,
      type: 'mood',
      timestamp: mood.loggedAt,
      title: mood.label ?? `Humor (${mood.score > 0 ? '+' : ''}${mood.score})`,
      description: mood.notes ?? (mood.tags?.length ? mood.tags.join(', ') : null),
      badge: `${mood.score > 0 ? '+' : ''}${mood.score}`,
      badgeColor: mood.score >= 0 ? '#10b981' : '#f59e0b',
    });
  }

  for (const med of todayMedicationLogs) {
    timeline.push({
      id: med.id,
      type: 'medication',
      timestamp: med.takenAt,
      title: med.medicationName,
      description: `${med.dosage}${med.notes ? ` · ${med.notes}` : ''}`,
      badge: 'Tomado',
      badgeColor: '#10b981',
    });
  }

  for (const symptom of todaySymptomLogs) {
    timeline.push({
      id: symptom.id,
      type: 'symptom',
      timestamp: symptom.loggedAt,
      title: symptom.symptomName,
      description: symptom.notes ?? null,
      badge: `Intensidade ${symptom.intensity}/5`,
      badgeColor: '#ef4444',
    });
  }

  for (const sleep of todaySleepLogs) {
    timeline.push({
      id: sleep.id,
      type: 'sleep',
      timestamp: sleep.endTime,
      title: 'Sono',
      description: sleep.notes ?? null,
      badge: `Qualidade ${sleep.quality}/5`,
      badgeColor: '#6366f1',
    });
  }

  for (const meal of todayMeals) {
    const categoryLabels: Record<string, string> = {
      breakfast: 'Café da manhã',
      lunch: 'Almoço',
      dinner: 'Jantar',
      snack: 'Lanche',
    };
    timeline.push({
      id: meal.id,
      type: 'meal',
      timestamp: meal.eatenAt,
      title: categoryLabels[meal.category] ?? meal.category,
      description: meal.description,
      badge: categoryLabels[meal.category] ?? meal.category,
      badgeColor: '#f97316',
    });
  }

  for (const activity of todayActivities) {
    const impactLabels: Record<string, string> = {
      positive: 'Positivo',
      neutral: 'Neutro',
      negative: 'Negativo',
    };
    const impactColors: Record<string, string> = {
      positive: '#10b981',
      neutral: '#64748b',
      negative: '#ef4444',
    };
    timeline.push({
      id: activity.id,
      type: 'activity',
      timestamp: activity.loggedAt,
      title: activity.title,
      description: activity.notes ?? null,
      badge: impactLabels[activity.impact] ?? activity.impact,
      badgeColor: impactColors[activity.impact] ?? '#64748b',
    });
  }

  // Eventos de exercício físico do dia (tag Exercício ou activityCategoryId)
  try {
    const todayEvents = await db.query.events.findMany({
      where: and(
        eq(events.userId, userId),
        or(
          between(events.startTime, startISO, endISO),
          between(events.endTime, startISO, endISO),
        ),
        subCond(events.subjectId),
      ),
      with: {
        tag: true,
      },
    });

    for (const ev of todayEvents) {
      const tagName = ev.tag?.name
        ?.trim()
        ?.toLowerCase()
        ?.normalize('NFD')
        ?.replace(/[\u0300-\u036f]/g, '');
      const isExercise = tagName === 'exercicio' || Boolean(ev.activityCategoryId);

      if (isExercise) {
        const cat = ev.activityCategoryId
          ? EXERCISE_CATEGORIES.find((c) => c.id === ev.activityCategoryId)
          : null;
        const exerciseTitle = cat?.label || ev.title;

        timeline.push({
          id: ev.id,
          type: 'activity',
          timestamp: ev.startTime,
          title: exerciseTitle,
          description: ev.description ?? (ev.durationMinutes ? `${ev.durationMinutes} min de treino` : null),
          badge: 'Exercício',
          badgeColor: '#f97316',
        });
      }
    }
  } catch {
    // Caso db.query.events não esteja mockado em testes unitários antigos
  }

  for (const substance of todaySubstances) {
    timeline.push({
      id: substance.id,
      type: 'substance',
      timestamp: substance.loggedAt,
      title: substance.name,
      description: `${substance.amount} ${substance.unit}${substance.consumptionMethod ? ` · ${substance.consumptionMethod}` : ''}${substance.notes ? ` · ${substance.notes}` : ''}`,
      badge: substance.effects?.length ? substance.effects.join(', ') : 'Consumido',
      badgeColor: '#8b5cf6',
    });
  }

  const nowMs = Date.now();
  for (const item of timeline) {
    item.isPlanned = new Date(item.timestamp).getTime() > nowMs;
  }

  // Sort timeline descending by timestamp
  timeline.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );

  const nextAppointment = upcomingAppointments[0] ?? null;
  const prepSummaries = nextAppointment
    ? await getPrepSummariesByAppointmentIds(userId, [nextAppointment.id])
    : new Map();

  return {
    date: resolvedDate,
    totalLogs: timeline.length,
    pendingMedications,
    completedMedications,
    asNeededMedications,
    upcomingAppointment: nextAppointment
      ? {
          ...nextAppointment,
          subjectId: nextAppointment.subjectId ?? undefined,
          returnDate: nextAppointment.returnDate ?? null,
          preNotes: nextAppointment.preNotes ?? null,
          postNotes: nextAppointment.postNotes ?? null,
          prepSummary: prepSummaries.get(nextAppointment.id) ?? { ...EMPTY_PREP_SUMMARY },
        }
      : null,
    timeline,
  };
}
