import {
  Habit,
  HabitInput,
  HabitLog,
  HabitLogInput,
  HabitsTodaySummary,
  HabitWithProgress,
} from '@health-tracker/shared';
import { and, asc, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { db } from '../../db/client.js';
import { habitLogs, habits } from '../../db/schema.js';

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(dateStr: string, days: number): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calculateStreaks(
  completedDates: string[],
  referenceDate: string = getTodayDateString(),
): { currentStreak: number; bestStreak: number } {
  if (!completedDates || completedDates.length === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  // Unique sorted dates
  const uniqueSortedDates = Array.from(new Set(completedDates)).sort();
  const dateSet = new Set(uniqueSortedDates);

  // Best streak calculation
  let bestStreak = 0;
  let currentRun = 0;
  let previousDate: string | null = null;

  for (const date of uniqueSortedDates) {
    if (!previousDate) {
      currentRun = 1;
    } else {
      const expectedNext = addDays(previousDate, 1);
      if (date === expectedNext) {
        currentRun += 1;
      } else {
        currentRun = 1;
      }
    }
    if (currentRun > bestStreak) {
      bestStreak = currentRun;
    }
    previousDate = date;
  }

  // Current streak calculation
  // Check if completed today or yesterday
  const completedToday = dateSet.has(referenceDate);
  const yesterday = addDays(referenceDate, -1);
  const completedYesterday = dateSet.has(yesterday);

  let currentStreak = 0;

  if (completedToday || completedYesterday) {
    let checkDate = completedToday ? referenceDate : yesterday;
    while (dateSet.has(checkDate)) {
      currentStreak += 1;
      checkDate = addDays(checkDate, -1);
    }
  }

  return { currentStreak, bestStreak };
}

function formatHabit(row: typeof habits.$inferSelect): Habit {
  let customDays: number[] | null = null;
  if (row.customDays) {
    try {
      customDays = JSON.parse(row.customDays);
    } catch {
      customDays = null;
    }
  }

  return {
    id: row.id,
    userId: row.userId,
    subjectId: row.subjectId ?? null,
    name: row.name,
    description: row.description ?? null,
    frequency: (row.frequency as any) || 'daily',
    targetDaysPerWeek: row.targetDaysPerWeek ?? null,
    customDays: Array.isArray(customDays) ? customDays : null,
    targetCount: row.targetCount ?? 1,
    unit: row.unit ?? null,
    ritual: (row.ritual as any) || 'anytime',
    icon: row.icon ?? null,
    color: row.color ?? null,
    isArchived: Boolean(row.isArchived),
    createdAt: row.createdAt,
  };
}

function enhanceHabitWithProgress(
  habit: Habit,
  logs: Array<typeof habitLogs.$inferSelect>,
  referenceDate: string = getTodayDateString(),
): HabitWithProgress {
  const completedDates = Array.from(new Set(logs.map((l) => l.completedDate))).sort();
  const todayLogs = logs.filter((l) => l.completedDate === referenceDate);
  const todayCount = todayLogs.reduce((acc, curr) => acc + (curr.count || 1), 0);
  const isCompletedToday = todayCount >= habit.targetCount;

  const { currentStreak, bestStreak } = calculateStreaks(completedDates, referenceDate);

  // Weekly completion rate: last 7 days ending at referenceDate
  let completedDaysInLast7Days = 0;
  for (let i = 0; i < 7; i++) {
    const d = addDays(referenceDate, -i);
    if (completedDates.includes(d)) {
      completedDaysInLast7Days += 1;
    }
  }

  let targetForWeek = 7;
  if (habit.frequency === 'weekly' && habit.targetDaysPerWeek) {
    targetForWeek = habit.targetDaysPerWeek;
  } else if (habit.frequency === 'custom_days' && habit.customDays?.length) {
    targetForWeek = habit.customDays.length;
  }

  const weeklyCompletionRate = Math.min(
    100,
    Math.round((completedDaysInLast7Days / Math.max(1, targetForWeek)) * 100),
  );

  return {
    ...habit,
    isCompletedToday,
    todayCount,
    currentStreak,
    bestStreak,
    completedDates,
    weeklyCompletionRate,
  };
}

export async function listHabits(
  userId: string,
  subjectId?: string,
  options?: { includeArchived?: boolean; date?: string },
): Promise<HabitWithProgress[]> {
  const conditions = [eq(habits.userId, userId)];

  if (subjectId) {
    conditions.push(eq(habits.subjectId, subjectId));
  }

  if (!options?.includeArchived) {
    conditions.push(eq(habits.isArchived, false));
  }

  const habitRows = await db
    .select()
    .from(habits)
    .where(and(...conditions))
    .orderBy(asc(habits.ritual), asc(habits.name));

  if (habitRows.length === 0) {
    return [];
  }

  const habitIds = habitRows.map((h) => h.id);
  const allLogs = await db
    .select()
    .from(habitLogs)
    .where(and(eq(habitLogs.userId, userId), inArray(habitLogs.habitId, habitIds)));

  const refDate = options?.date || getTodayDateString();

  return habitRows.map((row) => {
    const formatted = formatHabit(row);
    const logsForHabit = allLogs.filter((l) => l.habitId === row.id);
    return enhanceHabitWithProgress(formatted, logsForHabit, refDate);
  });
}

export async function getHabitById(
  userId: string,
  id: string,
  date?: string,
): Promise<HabitWithProgress | null> {
  const [row] = await db
    .select()
    .from(habits)
    .where(and(eq(habits.userId, userId), eq(habits.id, id)))
    .limit(1);

  if (!row) {
    return null;
  }

  const logs = await db
    .select()
    .from(habitLogs)
    .where(and(eq(habitLogs.userId, userId), eq(habitLogs.habitId, id)));

  const formatted = formatHabit(row);
  return enhanceHabitWithProgress(formatted, logs, date || getTodayDateString());
}

export async function createHabit(
  userId: string,
  input: HabitInput,
): Promise<HabitWithProgress> {
  const now = new Date().toISOString();
  const id = randomUUID();

  const [row] = await db
    .insert(habits)
    .values({
      id,
      userId,
      subjectId: input.subjectId ?? null,
      name: input.name,
      description: input.description ?? null,
      frequency: input.frequency || 'daily',
      targetDaysPerWeek: input.targetDaysPerWeek ?? null,
      customDays: input.customDays ? JSON.stringify(input.customDays) : null,
      targetCount: input.targetCount || 1,
      unit: input.unit ?? null,
      ritual: input.ritual || 'anytime',
      icon: input.icon ?? null,
      color: input.color ?? null,
      isArchived: input.isArchived ?? false,
      createdAt: now,
    })
    .returning();

  const formatted = formatHabit(row);
  return enhanceHabitWithProgress(formatted, []);
}

export async function updateHabit(
  userId: string,
  id: string,
  input: HabitInput,
): Promise<HabitWithProgress | null> {
  const existing = await getHabitById(userId, id);
  if (!existing) {
    return null;
  }

  const [row] = await db
    .update(habits)
    .set({
      subjectId: input.subjectId !== undefined ? input.subjectId : existing.subjectId,
      name: input.name,
      description: input.description !== undefined ? input.description : existing.description,
      frequency: input.frequency || existing.frequency,
      targetDaysPerWeek:
        input.targetDaysPerWeek !== undefined
          ? input.targetDaysPerWeek
          : existing.targetDaysPerWeek,
      customDays:
        input.customDays !== undefined
          ? input.customDays
            ? JSON.stringify(input.customDays)
            : null
          : existing.customDays
            ? JSON.stringify(existing.customDays)
            : null,
      targetCount: input.targetCount || existing.targetCount,
      unit: input.unit !== undefined ? input.unit : existing.unit,
      ritual: input.ritual || existing.ritual,
      icon: input.icon !== undefined ? input.icon : existing.icon,
      color: input.color !== undefined ? input.color : existing.color,
      isArchived: input.isArchived !== undefined ? input.isArchived : existing.isArchived,
    })
    .where(and(eq(habits.userId, userId), eq(habits.id, id)))
    .returning();

  if (!row) return null;

  const logs = await db
    .select()
    .from(habitLogs)
    .where(and(eq(habitLogs.userId, userId), eq(habitLogs.habitId, id)));

  const formatted = formatHabit(row);
  return enhanceHabitWithProgress(formatted, logs);
}

export async function deleteHabit(userId: string, id: string): Promise<boolean> {
  const [deleted] = await db
    .delete(habits)
    .where(and(eq(habits.userId, userId), eq(habits.id, id)))
    .returning();

  return Boolean(deleted);
}

export async function checkInHabit(
  userId: string,
  input: HabitLogInput,
): Promise<HabitWithProgress> {
  const habit = await getHabitById(userId, input.habitId);
  if (!habit) {
    throw new Error('Hábito não encontrado');
  }

  // Check if log already exists for date
  const [existingLog] = await db
    .select()
    .from(habitLogs)
    .where(
      and(
        eq(habitLogs.userId, userId),
        eq(habitLogs.habitId, input.habitId),
        eq(habitLogs.completedDate, input.completedDate),
      ),
    )
    .limit(1);

  if (existingLog) {
    await db
      .update(habitLogs)
      .set({
        count: (existingLog.count || 1) + (input.count || 1),
        notes: input.notes !== undefined ? input.notes : existingLog.notes,
      })
      .where(eq(habitLogs.id, existingLog.id));
  } else {
    await db.insert(habitLogs).values({
      id: randomUUID(),
      habitId: input.habitId,
      userId,
      subjectId: input.subjectId ?? habit.subjectId ?? null,
      completedDate: input.completedDate,
      count: input.count || 1,
      notes: input.notes ?? null,
      createdAt: new Date().toISOString(),
    });
  }

  const updated = await getHabitById(userId, input.habitId, input.completedDate);
  return updated!;
}

export async function undoCheckInHabit(
  userId: string,
  habitId: string,
  completedDate: string,
): Promise<HabitWithProgress> {
  await db
    .delete(habitLogs)
    .where(
      and(
        eq(habitLogs.userId, userId),
        eq(habitLogs.habitId, habitId),
        eq(habitLogs.completedDate, completedDate),
      ),
    );

  const updated = await getHabitById(userId, habitId, completedDate);
  if (!updated) {
    throw new Error('Hábito não encontrado');
  }
  return updated;
}

export async function getHabitsTodaySummary(
  userId: string,
  subjectId?: string,
  date?: string,
): Promise<HabitsTodaySummary> {
  const refDate = date || getTodayDateString();
  const allHabits = await listHabits(userId, subjectId, {
    includeArchived: false,
    date: refDate,
  });

  const totalHabits = allHabits.length;
  const completedCount = allHabits.filter((h) => h.isCompletedToday).length;
  const pendingCount = totalHabits - completedCount;
  const completionPercentage =
    totalHabits > 0 ? Math.round((completedCount / totalHabits) * 100) : 0;

  return {
    totalHabits,
    completedCount,
    pendingCount,
    completionPercentage,
    habits: allHabits,
  };
}
