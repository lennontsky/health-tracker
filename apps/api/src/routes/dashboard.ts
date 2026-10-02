import { and, asc, between, eq, gte } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { db } from '../db/client.js';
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
} from '../db/schema.js';
import { toJsonSchema } from '../lib/swagger-schema.js';

const dashboardQuerySchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

const DEFAULT_RANGE_DAYS = 30;

function resolveRange(query: z.infer<typeof dashboardQuerySchema>) {
  const endDate = query.endDate ? new Date(query.endDate) : new Date();
  const startDate = query.startDate
    ? new Date(query.startDate)
    : new Date(endDate.getTime() - DEFAULT_RANGE_DAYS * 24 * 60 * 60 * 1000);

  return {
    startISO: startDate.toISOString(),
    endISO: endDate.toISOString(),
  };
}

export const dashboardRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    '/api/dashboard',
    {
      schema: {
        tags: ['dashboard'],
        summary:
          'Dados unificados (humor, medicamentos, sintomas, sono, refeições) para o gráfico',
        querystring: toJsonSchema(dashboardQuerySchema),
      },
    },
    async (request, reply) => {
      const parsedQuery = dashboardQuerySchema.safeParse(request.query);
      if (!parsedQuery.success) {
        return reply.code(400).send({
          error: 'Invalid dashboard query',
          details: parsedQuery.error.flatten(),
        });
      }

      const { startISO, endISO } = resolveRange(parsedQuery.data);
      const userId = request.userId;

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
              gte(appointments.appointmentAt, new Date().toISOString()),
            ),
          )
          .orderBy(asc(appointments.appointmentAt))
          .limit(5),
      ]);

      return {
        range: { startDate: startISO, endDate: endISO },
        mood: moodEntries,
        medications: medicationEntries,
        symptoms: symptomEntries,
        sleep: sleepEntries,
        meals: mealEntries,
        activities: activityEntries,
        substances: substanceEntries,
        upcomingAppointments,
      };
    },
  );
};
