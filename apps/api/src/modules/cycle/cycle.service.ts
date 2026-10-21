import {
  CycleLog,
  CycleLogInput,
  CyclePrediction,
  CyclePhase,
  FlowIntensity,
  CrampsSeverity,
} from '@health-tracker/shared';
import { and, asc, desc, eq, gte, isNull, lte } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { db } from '../../db/client.js';
import { cycleLogs } from '../../db/schema.js';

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

export function diffInDays(dateStrA: string, dateStrB: string): number {
  const [yA, mA, dA] = dateStrA.split('-').map(Number);
  const [yB, mB, dB] = dateStrB.split('-').map(Number);
  const utcA = Date.UTC(yA, mA - 1, dA);
  const utcB = Date.UTC(yB, mB - 1, dB);
  return Math.round((utcA - utcB) / (1000 * 60 * 60 * 24));
}

function formatCycleLog(row: typeof cycleLogs.$inferSelect): CycleLog {
  let symptoms: string[] = [];
  try {
    if (row.symptoms) {
      symptoms = typeof row.symptoms === 'string' ? JSON.parse(row.symptoms) : row.symptoms;
    }
  } catch {
    symptoms = [];
  }

  return {
    id: row.id,
    userId: row.userId,
    subjectId: row.subjectId ?? null,
    date: row.date,
    flow: row.flow as FlowIntensity,
    cramps: (row.cramps as CrampsSeverity) ?? 'none',
    mood: row.mood ?? null,
    symptoms: Array.isArray(symptoms) ? symptoms : [],
    notes: row.notes ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export interface ListCycleLogsFilter {
  subjectId?: string | null;
  startDate?: string;
  endDate?: string;
}

export async function listCycleLogs(
  userId: string,
  filter: ListCycleLogsFilter = {},
): Promise<CycleLog[]> {
  const conditions = [eq(cycleLogs.userId, userId)];

  if (filter.subjectId !== undefined) {
    if (filter.subjectId === null) {
      conditions.push(isNull(cycleLogs.subjectId));
    } else {
      conditions.push(eq(cycleLogs.subjectId, filter.subjectId));
    }
  }

  if (filter.startDate) {
    conditions.push(gte(cycleLogs.date, filter.startDate));
  }

  if (filter.endDate) {
    conditions.push(lte(cycleLogs.date, filter.endDate));
  }

  const rows = await db
    .select()
    .from(cycleLogs)
    .where(and(...conditions))
    .orderBy(desc(cycleLogs.date));

  return rows.map(formatCycleLog);
}

export async function getCycleLogById(
  userId: string,
  id: string,
): Promise<CycleLog | null> {
  const rows = await db
    .select()
    .from(cycleLogs)
    .where(and(eq(cycleLogs.id, id), eq(cycleLogs.userId, userId)))
    .limit(1);

  if (rows.length === 0) return null;
  return formatCycleLog(rows[0]);
}

export async function upsertCycleLog(
  userId: string,
  input: CycleLogInput,
): Promise<CycleLog> {
  const now = new Date().toISOString();
  const subjectId = input.subjectId ?? null;

  // Check if a log already exists for this (userId, subjectId, date)
  const existingConditions = [
    eq(cycleLogs.userId, userId),
    eq(cycleLogs.date, input.date),
  ];

  if (subjectId === null) {
    existingConditions.push(isNull(cycleLogs.subjectId));
  } else {
    existingConditions.push(eq(cycleLogs.subjectId, subjectId));
  }

  const existingRows = await db
    .select()
    .from(cycleLogs)
    .where(and(...existingConditions))
    .limit(1);

  const serializedSymptoms = JSON.stringify(input.symptoms ?? []);

  if (existingRows.length > 0) {
    const existing = existingRows[0];
    await db
      .update(cycleLogs)
      .set({
        flow: input.flow,
        cramps: input.cramps ?? 'none',
        mood: input.mood ?? null,
        symptoms: serializedSymptoms,
        notes: input.notes ?? null,
        updatedAt: now,
      })
      .where(eq(cycleLogs.id, existing.id));

    return (await getCycleLogById(userId, existing.id))!;
  }

  const newId = randomUUID();
  await db.insert(cycleLogs).values({
    id: newId,
    userId,
    subjectId,
    date: input.date,
    flow: input.flow,
    cramps: input.cramps ?? 'none',
    mood: input.mood ?? null,
    symptoms: serializedSymptoms,
    notes: input.notes ?? null,
    createdAt: now,
    updatedAt: now,
  });

  return (await getCycleLogById(userId, newId))!;
}

export async function deleteCycleLog(
  userId: string,
  id: string,
): Promise<boolean> {
  const existing = await getCycleLogById(userId, id);
  if (!existing) return false;

  await db
    .delete(cycleLogs)
    .where(and(eq(cycleLogs.id, id), eq(cycleLogs.userId, userId)));

  return true;
}

export interface PeriodCluster {
  startDate: string;
  endDate: string;
  durationDays: number;
}

export function detectPeriodsFromLogs(logs: CycleLog[]): PeriodCluster[] {
  // Filter logs with actual bleeding flow
  const bleedingLogs = logs
    .filter((log) => log.flow !== 'none')
    .sort((a, b) => a.date.localeCompare(b.date));

  if (bleedingLogs.length === 0) return [];

  const periods: PeriodCluster[] = [];
  let currentStart = bleedingLogs[0].date;
  let currentEnd = bleedingLogs[0].date;

  for (let i = 1; i < bleedingLogs.length; i++) {
    const logDate = bleedingLogs[i].date;
    const gap = diffInDays(logDate, currentEnd);

    // Gaps of <= 3 days are considered continuation of the same menstrual period
    if (gap <= 3) {
      currentEnd = logDate;
    } else {
      periods.push({
        startDate: currentStart,
        endDate: currentEnd,
        durationDays: diffInDays(currentEnd, currentStart) + 1,
      });
      currentStart = logDate;
      currentEnd = logDate;
    }
  }

  periods.push({
    startDate: currentStart,
    endDate: currentEnd,
    durationDays: diffInDays(currentEnd, currentStart) + 1,
  });

  return periods;
}

export async function getCyclePredictions(
  userId: string,
  subjectId?: string | null,
  referenceDate: string = getTodayDateString(),
): Promise<CyclePrediction> {
  const allLogs = await listCycleLogs(userId, { subjectId });
  const periods = detectPeriodsFromLogs(allLogs);

  if (periods.length === 0) {
    return {
      hasEnoughData: false,
      totalCyclesRecorded: 0,
      averageCycleLength: null,
      averagePeriodLength: null,
      lastPeriodStartDate: null,
      lastPeriodEndDate: null,
      nextPeriodStartDate: null,
      nextPeriodEndDate: null,
      fertileWindowStartDate: null,
      fertileWindowEndDate: null,
      ovulationDate: null,
      currentPhase: 'unknown',
      daysUntilNextPeriod: null,
      currentDayOfCycle: null,
    };
  }

  const lastPeriod = periods[periods.length - 1];
  const periodDurations = periods.map((p) => p.durationDays);
  const avgPeriodLength = Math.max(
    1,
    Math.round(periodDurations.reduce((acc, curr) => acc + curr, 0) / periodDurations.length),
  );

  // Cycle lengths: interval between the start of consecutive periods
  const cycleIntervals: number[] = [];
  for (let i = 0; i < periods.length - 1; i++) {
    const interval = diffInDays(periods[i + 1].startDate, periods[i].startDate);
    // Sensible biological window (18 to 60 days)
    if (interval >= 18 && interval <= 60) {
      cycleIntervals.push(interval);
    }
  }

  const hasEnoughData = cycleIntervals.length >= 1;
  const avgCycleLength = hasEnoughData
    ? Math.round(cycleIntervals.reduce((acc, curr) => acc + curr, 0) / cycleIntervals.length)
    : 28; // Default clinical estimate

  const nextPeriodStart = addDays(lastPeriod.startDate, avgCycleLength);
  const nextPeriodEnd = addDays(nextPeriodStart, avgPeriodLength - 1);

  // Ovulation typically occurs 14 days before next period start
  const ovulation = addDays(nextPeriodStart, -14);
  const fertileStart = addDays(ovulation, -5);
  const fertileEnd = addDays(ovulation, 1);

  const diffFromStart = diffInDays(referenceDate, lastPeriod.startDate);
  const currentDayOfCycle = diffFromStart >= 0 ? diffFromStart + 1 : null;
  const daysUntilNextPeriod = diffInDays(nextPeriodStart, referenceDate);

  // Determine current phase
  let currentPhase: CyclePhase = 'unknown';

  if (referenceDate >= lastPeriod.startDate && referenceDate <= lastPeriod.endDate) {
    currentPhase = 'menstrual';
  } else if (referenceDate >= fertileStart && referenceDate <= fertileEnd) {
    currentPhase = referenceDate === ovulation ? 'ovulatory' : 'follicular';
  } else if (referenceDate < fertileStart && currentDayOfCycle && currentDayOfCycle > avgPeriodLength) {
    currentPhase = 'follicular';
  } else if (referenceDate > fertileEnd) {
    currentPhase = 'luteal';
  }

  return {
    hasEnoughData,
    totalCyclesRecorded: periods.length,
    averageCycleLength: hasEnoughData ? avgCycleLength : null,
    averagePeriodLength: avgPeriodLength,
    lastPeriodStartDate: lastPeriod.startDate,
    lastPeriodEndDate: lastPeriod.endDate,
    nextPeriodStartDate: nextPeriodStart,
    nextPeriodEndDate: nextPeriodEnd,
    fertileWindowStartDate: fertileStart,
    fertileWindowEndDate: fertileEnd,
    ovulationDate: ovulation,
    currentPhase,
    daysUntilNextPeriod,
    currentDayOfCycle,
  };
}
