import { and, asc, between, eq, gte, isNotNull, or } from 'drizzle-orm';
import { db } from '../../db/client.js';
import {
  activities,
  appointments,
  medicationLogs,
  medications,
  meals,
  moodLogs,
  sleepLogs,
  symptomLogs,
  symptoms,
  substanceLogs,
} from '../../db/schema.js';
import {
  EMPTY_PREP_SUMMARY,
  buildAppointmentVisibilityCondition,
  getPrepSummariesByAppointmentIds,
} from '../appointments/appointments.service.js';

export async function getDashboardData(userId: string, startISO: string, endISO: string, subjectId?: string) {
  const subCond = (col: any) => (subjectId ? eq(col, subjectId) : undefined);

  const [
    moodEntries,
    medicationEntries,
    symptomEntries,
    sleepEntries,
    mealEntries,
    activityEntries,
    substanceEntries,
    upcomingAppointments,
  ] = await Promise.all([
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
      .orderBy(asc(moodLogs.loggedAt)),

    db
      .select({
        id: medicationLogs.id,
        userId: medicationLogs.userId,
        medicationId: medicationLogs.medicationId,
        medicationName: medications.name,
        dosage: medications.dosage,
        takenAt: medicationLogs.takenAt,
        notes: medicationLogs.notes,
      })
      .from(medicationLogs)
      .innerJoin(
        medications,
        and(
          eq(medicationLogs.medicationId, medications.id),
          eq(medicationLogs.userId, medications.userId),
        ),
      )
      .where(
        and(
          eq(medicationLogs.userId, userId),
          between(medicationLogs.takenAt, startISO, endISO),
          subCond(medicationLogs.subjectId),
        ),
      )
      .orderBy(asc(medicationLogs.takenAt)),

    db
      .select({
        id: symptomLogs.id,
        userId: symptomLogs.userId,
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
      .where(
        and(
          eq(symptomLogs.userId, userId),
          between(symptomLogs.loggedAt, startISO, endISO),
          subCond(symptomLogs.subjectId),
        ),
      )
      .orderBy(asc(symptomLogs.loggedAt)),

    db
      .select()
      .from(sleepLogs)
      .where(
        and(
          eq(sleepLogs.userId, userId),
          between(sleepLogs.startTime, startISO, endISO),
          subCond(sleepLogs.subjectId),
        ),
      )
      .orderBy(asc(sleepLogs.startTime)),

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
      .orderBy(asc(meals.eatenAt)),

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
      .orderBy(asc(activities.loggedAt)),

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
      .orderBy(asc(substanceLogs.loggedAt)),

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
      .limit(5),
  ]);

  const prepSummaries = await getPrepSummariesByAppointmentIds(
    userId,
    upcomingAppointments.map((a) => a.id),
  );

  return {
    moodEntries,
    medicationEntries,
    symptomEntries,
    sleepEntries,
    mealEntries,
    activityEntries,
    substanceEntries,
    upcomingAppointments: upcomingAppointments.map((appointment) => ({
      ...appointment,
      prepSummary: prepSummaries.get(appointment.id) ?? { ...EMPTY_PREP_SUMMARY },
    })),
  };
}
