import { and, desc, eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { activities } from '../../db/schema.js';
import type { activityLogSchema } from '@health-tracker/shared';
import { z } from 'zod';

export async function listActivities(userId: string, subjectId?: string) {
  const conditions = [eq(activities.userId, userId)];
  if (subjectId) {
    conditions.push(eq(activities.subjectId, subjectId));
  }
  return db
    .select()
    .from(activities)
    .where(and(...conditions))
    .orderBy(desc(activities.loggedAt));
}

export async function createActivity(userId: string, data: z.infer<typeof activityLogSchema>) {
  const [activity] = await db
    .insert(activities)
    .values({
      id: crypto.randomUUID(),
      userId,
      title: data.title,
      category: data.category,
      impact: data.impact,
      loggedAt: data.loggedAt
        ? new Date(data.loggedAt).toISOString()
        : new Date().toISOString(),
      durationMinutes: data.durationMinutes ?? null,
      notes: data.notes ?? null,
      createdAt: new Date().toISOString(),
    })
    .returning();

  return activity;
}

export async function deleteActivity(userId: string, id: string) {
  const [deleted] = await db
    .delete(activities)
    .where(
      and(
        eq(activities.id, id),
        eq(activities.userId, userId),
      ),
    )
    .returning({ id: activities.id });

  return deleted;
}
