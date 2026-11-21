import { and, asc, eq, gte, isNotNull, lte, or } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { appointments, events, financeRecurringBills, financeTransactions } from '../../db/schema.js';
import type { CalendarFeedItem } from '@health-tracker/shared';
import { buildAppointmentVisibilityCondition } from '../appointments/appointments.service.js';

const COLOR_NAME_TO_HEX: Record<string, string> = {
  indigo: '#6366f1',
  amber: '#f59e0b',
  emerald: '#10b981',
  sky: '#0ea5e9',
  purple: '#a855f7',
  rose: '#f43f5e',
  blue: '#3b82f6',
  orange: '#f97316',
};

export function expandRecurringEvent(
  ev: any,
  queryStart: Date,
  queryEnd: Date
): CalendarFeedItem[] {
  if (!ev.recurrenceRule) return [];
  let rule: any;
  try {
    rule = JSON.parse(ev.recurrenceRule);
  } catch {
    return [];
  }

  const occurrences: CalendarFeedItem[] = [];
  const baseStart = new Date(ev.startTime);
  const baseEnd = new Date(ev.endTime);
  const durationMs = Math.max(0, baseEnd.getTime() - baseStart.getTime());

  const freq = rule.frequency || 'weekly';
  const interval = Math.max(1, rule.interval || 1);
  const endType = rule.endType || 'never';
  const maxCount = endType === 'after' ? Math.max(1, rule.count || 10) : 500;
  const untilDate = endType === 'until' && rule.until ? new Date(`${rule.until}T23:59:59.999Z`) : null;

  let count = 0;

  const tagObj = ev.tag
    ? {
        id: ev.tag.id,
        userId: ev.tag.userId,
        name: ev.tag.name,
        color: ev.tag.color,
        emoji: ev.tag.emoji ?? null,
        isSystem: Boolean(ev.tag.isSystem),
        createdAt: ev.tag.createdAt,
      }
    : null;

  if (freq === 'weekly') {
    const daysOfWeek: number[] =
      rule.daysOfWeek && rule.daysOfWeek.length > 0
        ? rule.daysOfWeek
        : [baseStart.getDay()];

    const curr = new Date(baseStart);
    let iterations = 0;
    const maxIterations = 2000;

    while (count < maxCount && iterations < maxIterations) {
      iterations++;
      const dayOfWeek = curr.getDay();

      if (daysOfWeek.includes(dayOfWeek)) {
        const occStart = new Date(curr);
        occStart.setHours(
          baseStart.getHours(),
          baseStart.getMinutes(),
          baseStart.getSeconds(),
          baseStart.getMilliseconds()
        );

        if (occStart >= baseStart) {
          if (untilDate && occStart > untilDate) {
            break;
          }

          count++;
          const occEnd = new Date(occStart.getTime() + durationMs);
          const occDateKey = occStart.toISOString().slice(0, 10);
          const isSkipped = Boolean(rule.exceptions && rule.exceptions.includes(occDateKey));

          if (!isSkipped && occStart <= queryEnd && occEnd >= queryStart) {
            occurrences.push({
              id: count === 1 ? ev.id : `${ev.id}_occ_${count}`,
              type: 'event',
              title: ev.title,
              description: ev.description,
              location: ev.location,
              startTime: occStart.toISOString(),
              endTime: occEnd.toISOString(),
              isAllDay: Boolean(ev.isAllDay),
              tagId: ev.tagId,
              tag: tagObj,
              subjectId: ev.subjectId,
              activityCategoryId: ev.activityCategoryId ?? null,
              durationMinutes: ev.durationMinutes ?? null,
              photoUrl: ev.photoUrl ?? null,
              emoji: ev.emoji || ev.tag?.emoji || null,
              isRecurring: true,
              recurringEventId: ev.id,
              recurrence: rule,
              originalItem: {
                ...ev,
                startTime: occStart.toISOString(),
                endTime: occEnd.toISOString(),
                tag: tagObj,
                isRecurring: true,
                recurringEventId: ev.id,
                recurrence: rule,
              },
            });
          }

          if (endType === 'after' && count >= maxCount) {
            break;
          }
        }
      }

      curr.setDate(curr.getDate() + 1);
    }
  } else if (freq === 'daily') {
    let currStart = new Date(baseStart);
    while (count < maxCount) {
      if (untilDate && currStart > untilDate) break;
      count++;
      const currEnd = new Date(currStart.getTime() + durationMs);
      const occDateKey = currStart.toISOString().slice(0, 10);
      const isSkipped = Boolean(rule.exceptions && rule.exceptions.includes(occDateKey));

      if (!isSkipped && currStart <= queryEnd && currEnd >= queryStart) {
        occurrences.push({
          id: count === 1 ? ev.id : `${ev.id}_occ_${count}`,
          type: 'event',
          title: ev.title,
          description: ev.description,
          location: ev.location,
          startTime: currStart.toISOString(),
          endTime: currEnd.toISOString(),
          isAllDay: Boolean(ev.isAllDay),
          tagId: ev.tagId,
          tag: tagObj,
          subjectId: ev.subjectId,
          activityCategoryId: ev.activityCategoryId ?? null,
          durationMinutes: ev.durationMinutes ?? null,
          photoUrl: ev.photoUrl ?? null,
          emoji: ev.emoji || ev.tag?.emoji || null,
          isRecurring: true,
          recurringEventId: ev.id,
          recurrence: rule,
          originalItem: {
            ...ev,
            startTime: currStart.toISOString(),
            endTime: currEnd.toISOString(),
            isRecurring: true,
            recurringEventId: ev.id,
            recurrence: rule,
          },
        });
      }
      if (endType === 'after' && count >= maxCount) break;
      currStart = new Date(currStart.getTime() + interval * 86400000);
    }
  } else if (freq === 'monthly') {
    let currStart = new Date(baseStart);
    while (count < maxCount) {
      if (untilDate && currStart > untilDate) break;
      count++;
      const currEnd = new Date(currStart.getTime() + durationMs);
      const occDateKey = currStart.toISOString().slice(0, 10);
      const isSkipped = Boolean(rule.exceptions && rule.exceptions.includes(occDateKey));

      if (!isSkipped && currStart <= queryEnd && currEnd >= queryStart) {
        occurrences.push({
          id: count === 1 ? ev.id : `${ev.id}_occ_${count}`,
          type: 'event',
          title: ev.title,
          description: ev.description,
          location: ev.location,
          startTime: currStart.toISOString(),
          endTime: currEnd.toISOString(),
          isAllDay: Boolean(ev.isAllDay),
          tagId: ev.tagId,
          tag: tagObj,
          subjectId: ev.subjectId,
          activityCategoryId: ev.activityCategoryId ?? null,
          durationMinutes: ev.durationMinutes ?? null,
          photoUrl: ev.photoUrl ?? null,
          emoji: ev.emoji || ev.tag?.emoji || null,
          isRecurring: true,
          recurringEventId: ev.id,
          recurrence: rule,
          originalItem: {
            ...ev,
            startTime: currStart.toISOString(),
            endTime: currEnd.toISOString(),
            isRecurring: true,
            recurringEventId: ev.id,
            recurrence: rule,
          },
        });
      }
      if (endType === 'after' && count >= maxCount) break;
      const nextStart = new Date(currStart);
      nextStart.setMonth(nextStart.getMonth() + interval);
      currStart = nextStart;
    }
  } else if (freq === 'yearly') {
    let currStart = new Date(baseStart);
    while (count < maxCount) {
      if (untilDate && currStart > untilDate) break;
      count++;
      const currEnd = new Date(currStart.getTime() + durationMs);
      const occDateKey = currStart.toISOString().slice(0, 10);
      const isSkipped = Boolean(rule.exceptions && rule.exceptions.includes(occDateKey));

      if (!isSkipped && currStart <= queryEnd && currEnd >= queryStart) {
        occurrences.push({
          id: count === 1 ? ev.id : `${ev.id}_occ_${count}`,
          type: 'event',
          title: ev.title,
          description: ev.description,
          location: ev.location,
          startTime: currStart.toISOString(),
          endTime: currEnd.toISOString(),
          isAllDay: Boolean(ev.isAllDay),
          tagId: ev.tagId,
          tag: tagObj,
          subjectId: ev.subjectId,
          activityCategoryId: ev.activityCategoryId ?? null,
          durationMinutes: ev.durationMinutes ?? null,
          photoUrl: ev.photoUrl ?? null,
          emoji: ev.emoji || ev.tag?.emoji || null,
          isRecurring: true,
          recurringEventId: ev.id,
          recurrence: rule,
          originalItem: {
            ...ev,
            startTime: currStart.toISOString(),
            endTime: currEnd.toISOString(),
            isRecurring: true,
            recurringEventId: ev.id,
            recurrence: rule,
          },
        });
      }
      if (endType === 'after' && count >= maxCount) break;
      const nextStart = new Date(currStart);
      nextStart.setFullYear(nextStart.getFullYear() + interval);
      currStart = nextStart;
    }
  }

  return occurrences;
}


function expandRecurringAppointment(
  apt: any,
  queryStart: Date,
  queryEnd: Date
): CalendarFeedItem[] {
  if (!apt.recurrenceRule) return [];
  let rule: any;
  try {
    rule = JSON.parse(apt.recurrenceRule);
  } catch {
    return [];
  }

  const occurrences: CalendarFeedItem[] = [];
  const baseStart = new Date(apt.appointmentAt);
  const baseEnd = apt.endTime
    ? new Date(apt.endTime)
    : new Date(baseStart.getTime() + 60 * 60 * 1000);
  const durationMs = Math.max(0, baseEnd.getTime() - baseStart.getTime());

  const freq = rule.frequency || 'weekly';
  const interval = Math.max(1, rule.interval || 1);
  const endType = rule.endType || 'never';
  const maxCount = endType === 'after' ? Math.max(1, rule.count || 10) : 500;
  const untilDate = endType === 'until' && rule.until ? new Date(`${rule.until}T23:59:59.999Z`) : null;

  let count = 0;

  const tagObj = apt.tag
    ? {
        id: apt.tag.id,
        userId: apt.tag.userId,
        name: apt.tag.name,
        color: apt.tag.color,
        isSystem: Boolean(apt.tag.isSystem),
        createdAt: apt.tag.createdAt,
      }
    : {
        id: 't-health-fallback',
        userId: apt.userId,
        name: 'Saúde',
        color: '#10b981',
        isSystem: true,
        createdAt: apt.createdAt,
      };

  if (freq === 'weekly') {
    const daysOfWeek: number[] = (rule.daysOfWeek && rule.daysOfWeek.length > 0)
      ? rule.daysOfWeek
      : [baseStart.getUTCDay()];

    let currentWeekStart = new Date(baseStart);
    currentWeekStart.setUTCDate(currentWeekStart.getUTCDate() - currentWeekStart.getUTCDay());

    let maxWeeks = 260; // 5 years cap
    let weekIndex = 0;

    while (weekIndex < maxWeeks && count < maxCount) {
      for (const d of daysOfWeek) {
        const occStart = new Date(currentWeekStart);
        occStart.setUTCDate(occStart.getUTCDate() + d);
        occStart.setUTCHours(baseStart.getUTCHours(), baseStart.getUTCMinutes(), baseStart.getUTCSeconds(), baseStart.getUTCMilliseconds());

        if (occStart < baseStart) continue;

        if (untilDate && occStart > untilDate) {
          weekIndex = maxWeeks;
          break;
        }

        const dateStr = occStart.toISOString().slice(0, 10);
        if (rule.exceptions && Array.isArray(rule.exceptions) && rule.exceptions.includes(dateStr)) {
          count++;
          if (count >= maxCount) break;
          continue;
        }

        count++;
        const occEnd = new Date(occStart.getTime() + durationMs);

        if (occEnd >= queryStart && occStart <= queryEnd) {
          const occId = `${apt.id}_occ_${occStart.getTime()}`;
          occurrences.push({
            id: occId,
            type: 'appointment',
            title: `${apt.specialty} - ${apt.professionalName}`,
            description: apt.preNotes || apt.postNotes,
            location: 'Consultório / Clínica',
            startTime: occStart.toISOString(),
            endTime: occEnd.toISOString(),
            isAllDay: false,
            tagId: apt.tagId,
            tag: tagObj,
            subjectId: apt.subjectId,
            status: apt.status as any,
            isRecurring: true,
            recurringEventId: apt.id,
            recurrence: rule,
            originalItem: {
              ...apt,
              id: occId,
              appointmentAt: occStart.toISOString(),
              endTime: occEnd.toISOString(),
              isRecurring: true,
              recurringAppointmentId: apt.id,
              recurrence: rule,
            },
          });
        }

        if (count >= maxCount) break;
      }
      currentWeekStart.setUTCDate(currentWeekStart.getUTCDate() + 7 * interval);
      weekIndex++;
    }
  } else if (freq === 'daily') {
    let curr = new Date(baseStart);
    while (count < maxCount) {
      if (untilDate && curr > untilDate) break;

      const dateStr = curr.toISOString().slice(0, 10);
      if (rule.exceptions && Array.isArray(rule.exceptions) && rule.exceptions.includes(dateStr)) {
        count++;
        curr.setUTCDate(curr.getUTCDate() + interval);
        continue;
      }

      count++;
      const occEnd = new Date(curr.getTime() + durationMs);
      if (occEnd >= queryStart && curr <= queryEnd) {
        const occId = `${apt.id}_occ_${curr.getTime()}`;
        occurrences.push({
          id: occId,
          type: 'appointment',
          title: `${apt.specialty} - ${apt.professionalName}`,
          description: apt.preNotes || apt.postNotes,
          location: 'Consultório / Clínica',
          startTime: curr.toISOString(),
          endTime: occEnd.toISOString(),
          isAllDay: false,
          tagId: apt.tagId,
          tag: tagObj,
          subjectId: apt.subjectId,
          status: apt.status as any,
          isRecurring: true,
          recurringEventId: apt.id,
          recurrence: rule,
          originalItem: {
            ...apt,
            id: occId,
            appointmentAt: curr.toISOString(),
            endTime: occEnd.toISOString(),
            isRecurring: true,
            recurringAppointmentId: apt.id,
            recurrence: rule,
          },
        });
      }

      curr.setUTCDate(curr.getUTCDate() + interval);
    }
  } else if (freq === 'monthly') {
    let curr = new Date(baseStart);
    while (count < maxCount) {
      if (untilDate && curr > untilDate) break;

      const dateStr = curr.toISOString().slice(0, 10);
      if (rule.exceptions && Array.isArray(rule.exceptions) && rule.exceptions.includes(dateStr)) {
        count++;
        curr.setUTCMonth(curr.getUTCMonth() + interval);
        continue;
      }

      count++;
      const occEnd = new Date(curr.getTime() + durationMs);
      if (occEnd >= queryStart && curr <= queryEnd) {
        const occId = `${apt.id}_occ_${curr.getTime()}`;
        occurrences.push({
          id: occId,
          type: 'appointment',
          title: `${apt.specialty} - ${apt.professionalName}`,
          description: apt.preNotes || apt.postNotes,
          location: 'Consultório / Clínica',
          startTime: curr.toISOString(),
          endTime: occEnd.toISOString(),
          isAllDay: false,
          tagId: apt.tagId,
          tag: tagObj,
          subjectId: apt.subjectId,
          status: apt.status as any,
          isRecurring: true,
          recurringEventId: apt.id,
          recurrence: rule,
          originalItem: {
            ...apt,
            id: occId,
            appointmentAt: curr.toISOString(),
            endTime: occEnd.toISOString(),
            isRecurring: true,
            recurringAppointmentId: apt.id,
            recurrence: rule,
          },
        });
      }

      curr.setUTCMonth(curr.getUTCMonth() + interval);
    }
  } else if (freq === 'yearly') {
    let curr = new Date(baseStart);
    while (count < maxCount) {
      if (untilDate && curr > untilDate) break;

      const dateStr = curr.toISOString().slice(0, 10);
      if (rule.exceptions && Array.isArray(rule.exceptions) && rule.exceptions.includes(dateStr)) {
        count++;
        curr.setUTCFullYear(curr.getUTCFullYear() + interval);
        continue;
      }

      count++;
      const occEnd = new Date(curr.getTime() + durationMs);
      if (occEnd >= queryStart && curr <= queryEnd) {
        const occId = `${apt.id}_occ_${curr.getTime()}`;
        occurrences.push({
          id: occId,
          type: 'appointment',
          title: `${apt.specialty} - ${apt.professionalName}`,
          description: apt.preNotes || apt.postNotes,
          location: 'Consultório / Clínica',
          startTime: curr.toISOString(),
          endTime: occEnd.toISOString(),
          isAllDay: false,
          tagId: apt.tagId,
          tag: tagObj,
          subjectId: apt.subjectId,
          status: apt.status as any,
          isRecurring: true,
          recurringEventId: apt.id,
          recurrence: rule,
          originalItem: {
            ...apt,
            id: occId,
            appointmentAt: curr.toISOString(),
            endTime: occEnd.toISOString(),
            isRecurring: true,
            recurringAppointmentId: apt.id,
            recurrence: rule,
          },
        });
      }

      curr.setUTCFullYear(curr.getUTCFullYear() + interval);
    }
  }

  return occurrences;
}

export async function getCalendarFeed(
  userId: string,
  filters: { startDate?: string; endDate?: string; subjectId?: string }
): Promise<CalendarFeedItem[]> {
  const nonRecurringConditions = [
    eq(events.userId, userId),
    eq(events.isRecurring, false),
  ];
  if (filters.startDate) {
    nonRecurringConditions.push(gte(events.endTime, filters.startDate));
  }
  if (filters.endDate) {
    nonRecurringConditions.push(lte(events.startTime, filters.endDate));
  }
  if (filters.subjectId) {
    nonRecurringConditions.push(eq(events.subjectId, filters.subjectId));
  }

  const recurringConditions = [
    eq(events.userId, userId),
    eq(events.isRecurring, true),
  ];
  if (filters.endDate) {
    recurringConditions.push(lte(events.startTime, filters.endDate));
  }
  if (filters.subjectId) {
    recurringConditions.push(eq(events.subjectId, filters.subjectId));
  }

  const whereEventCondition = or(
    and(...nonRecurringConditions),
    and(...recurringConditions)
  );

  const nonRecurringApptConditions = [
    eq(appointments.userId, userId),
    eq(appointments.isRecurring, false),
  ];
  if (filters.startDate) {
    nonRecurringApptConditions.push(gte(appointments.appointmentAt, filters.startDate));
  }
  if (filters.endDate) {
    nonRecurringApptConditions.push(lte(appointments.appointmentAt, filters.endDate));
  }
  if (filters.subjectId) {
    nonRecurringApptConditions.push(eq(appointments.subjectId, filters.subjectId));
  }

  const recurringApptConditions = [
    eq(appointments.userId, userId),
    eq(appointments.isRecurring, true),
  ];
  if (filters.endDate) {
    recurringApptConditions.push(lte(appointments.appointmentAt, filters.endDate));
  }
  if (filters.subjectId) {
    recurringApptConditions.push(eq(appointments.subjectId, filters.subjectId));
  }

  const apptVisibility = buildAppointmentVisibilityCondition(userId, filters.subjectId);

  const whereApptCondition = and(
    apptVisibility,
    or(
      and(...nonRecurringApptConditions),
      and(...recurringApptConditions)
    ),
  );

  const [eventsList, appointmentsList, recurringBillsList, paidTxs] = await Promise.all([
    db.query.events.findMany({
      where: whereEventCondition,
      with: {
        tag: true,
      },
      orderBy: [asc(events.startTime)],
    }),
    db.query.appointments.findMany({
      where: whereApptCondition,
      with: {
        tag: true,
        attachments: true,
      },
      orderBy: [asc(appointments.appointmentAt)],
    }),
    db.query.financeRecurringBills?.findMany
      ? db.query.financeRecurringBills.findMany({
          where: and(
            eq(financeRecurringBills.userId, userId),
            eq(financeRecurringBills.isActive, true)
          ),
          with: {
            category: true,
          },
          orderBy: [asc(financeRecurringBills.dueDay)],
        })
      : Promise.resolve([]),
    db.query.financeTransactions?.findMany
      ? db.query.financeTransactions.findMany({
          where: and(
            eq(financeTransactions.userId, userId),
            eq(financeTransactions.type, 'expense'),
            isNotNull(financeTransactions.recurringBillId)
          ),
        })
      : Promise.resolve([]),
  ]);

  const feed: CalendarFeedItem[] = [];

  const qStart = filters.startDate ? new Date(filters.startDate) : new Date('1970-01-01');
  const qEnd = filters.endDate ? new Date(filters.endDate) : new Date('2099-12-31');

  for (const ev of eventsList) {
    if (ev.isRecurring && ev.recurrenceRule) {
      const expanded = expandRecurringEvent(ev, qStart, qEnd);
      feed.push(...expanded);
    } else {
      feed.push({
        id: ev.id,
        type: 'event',
        title: ev.title,
        description: ev.description,
        location: ev.location,
        startTime: ev.startTime,
        endTime: ev.endTime,
        isAllDay: Boolean(ev.isAllDay),
        tagId: ev.tagId,
        tag: ev.tag ? {
          id: ev.tag.id,
          userId: ev.tag.userId,
          name: ev.tag.name,
          color: ev.tag.color,
          emoji: ev.tag.emoji ?? null,
          isSystem: Boolean(ev.tag.isSystem),
          createdAt: ev.tag.createdAt,
        } : null,
        subjectId: ev.subjectId,
        activityCategoryId: ev.activityCategoryId ?? null,
        durationMinutes: ev.durationMinutes ?? null,
        photoUrl: ev.photoUrl ?? null,
        emoji: ev.emoji || ev.tag?.emoji || null,
        isRecurring: Boolean(ev.isRecurring),
        recurringEventId: ev.recurringEventId,
        recurrence: ev.recurrenceRule ? JSON.parse(ev.recurrenceRule) : null,
        originalItem: {
          id: ev.id,
          userId: ev.userId,
          familyId: ev.familyId,
          createdByUserId: ev.createdByUserId,
          subjectId: ev.subjectId,
          title: ev.title,
          description: ev.description,
          location: ev.location,
          startTime: ev.startTime,
          endTime: ev.endTime,
          isAllDay: Boolean(ev.isAllDay),
          tagId: ev.tagId,
          tag: ev.tag ? {
            id: ev.tag.id,
            userId: ev.tag.userId,
            name: ev.tag.name,
            color: ev.tag.color,
            emoji: ev.tag.emoji ?? null,
            isSystem: Boolean(ev.tag.isSystem),
            createdAt: ev.tag.createdAt,
          } : null,
          activityCategoryId: ev.activityCategoryId ?? null,
          durationMinutes: ev.durationMinutes ?? null,
          photoUrl: ev.photoUrl ?? null,
          emoji: ev.emoji || ev.tag?.emoji || null,
          createdAt: ev.createdAt,
          isRecurring: Boolean(ev.isRecurring),
          recurringEventId: ev.recurringEventId,
          recurrence: ev.recurrenceRule ? JSON.parse(ev.recurrenceRule) : null,
        },
      });
    }
  }

  for (const apt of appointmentsList) {
    if (apt.isRecurring && apt.recurrenceRule) {
      const expanded = expandRecurringAppointment(apt, qStart, qEnd);
      feed.push(...expanded);
    } else {
      const startTime = apt.appointmentAt;
      const endTime =
        apt.endTime ||
        new Date(new Date(startTime).getTime() + 60 * 60 * 1000).toISOString();

      feed.push({
        id: apt.id,
        type: 'appointment',
        title: `${apt.specialty} - ${apt.professionalName}`,
        description: apt.preNotes || apt.postNotes,
        location: 'Consultório / Clínica',
        startTime,
        endTime,
        isAllDay: false,
        tagId: apt.tagId,
        tag: apt.tag ? {
          id: apt.tag.id,
          userId: apt.tag.userId,
          name: apt.tag.name,
          color: apt.tag.color,
          isSystem: Boolean(apt.tag.isSystem),
          createdAt: apt.tag.createdAt,
        } : {
          id: 't-health-fallback',
          userId: apt.userId,
          name: 'Saúde',
          color: '#10b981',
          isSystem: true,
          createdAt: apt.createdAt,
        },
        subjectId: apt.subjectId,
        status: apt.status as any,
        isRecurring: Boolean(apt.isRecurring),
        recurringEventId: apt.recurringAppointmentId,
        recurrence: apt.recurrenceRule ? JSON.parse(apt.recurrenceRule) : null,
        originalItem: {
          id: apt.id,
          userId: apt.userId,
          subjectId: apt.subjectId || undefined,
          tagId: apt.tagId || undefined,
          specialty: apt.specialty,
          professionalName: apt.professionalName,
          appointmentAt: apt.appointmentAt,
          status: apt.status as any,
          preNotes: apt.preNotes,
          postNotes: apt.postNotes,
          returnDate: apt.returnDate,
          attachments: apt.attachments as any,
          isRecurring: Boolean(apt.isRecurring),
          recurringAppointmentId: apt.recurringAppointmentId,
          recurrence: apt.recurrenceRule ? JSON.parse(apt.recurrenceRule) : null,
          createdAt: apt.createdAt,
        },
      });
    }
  }

  if (recurringBillsList && recurringBillsList.length > 0) {
    const paidMap = new Map<string, any>();
    if (paidTxs) {
      for (const tx of paidTxs) {
        if (tx.recurringBillId && tx.transactionDate) {
          const mYear = tx.transactionDate.slice(0, 7);
          paidMap.set(`${tx.recurringBillId}_${mYear}`, tx);
        }
      }
    }

    const curr = new Date(qStart.getFullYear(), qStart.getMonth(), 1);
    const endMonth = new Date(qEnd.getFullYear(), qEnd.getMonth(), 1);

    while (curr <= endMonth) {
      const year = curr.getFullYear();
      const month = curr.getMonth() + 1;
      const monthYear = `${year}-${String(month).padStart(2, '0')}`;
      const daysInMonth = new Date(year, month, 0).getDate();

      for (const bill of recurringBillsList) {
        const actualDueDay = Math.min(bill.dueDay, daysInMonth);
        const dayStr = String(actualDueDay).padStart(2, '0');
        const monthStr = String(month).padStart(2, '0');
        const dateKey = `${year}-${monthStr}-${dayStr}`;

        const occStart = new Date(`${dateKey}T00:00:00.000Z`);
        const occEnd = new Date(`${dateKey}T23:59:59.999Z`);

        if (occEnd >= qStart && occStart <= qEnd) {
          const paidTx = paidMap.get(`${bill.id}_${monthYear}`);
          const catName = bill.category?.name || 'Conta Fixa';
          const catColor = bill.category?.color || 'amber';
          const hexColor = catColor.startsWith('#')
            ? catColor
            : (COLOR_NAME_TO_HEX[catColor] || '#f59e0b');

          feed.push({
            id: `bill_${bill.id}_${monthYear}`,
            type: 'recurring_bill',
            title: bill.title,
            description: `Vencimento dia ${actualDueDay} • ${catName}`,
            startTime: `${dateKey}T12:00:00.000Z`,
            endTime: `${dateKey}T12:00:00.000Z`,
            isAllDay: true,
            tagId: bill.categoryId || null,
            tag: {
              id: bill.categoryId || 't-finance',
              userId: bill.userId,
              name: catName,
              color: hexColor,
              isSystem: true,
              createdAt: bill.createdAt,
            },
            billDetails: {
              billId: bill.id,
              expectedAmount: bill.expectedAmount,
              paidAmount: paidTx?.amount,
              paidAt: paidTx?.transactionDate,
              paidTransactionId: paidTx?.id,
              status: paidTx ? 'paid' : 'pending',
              categoryId: bill.categoryId,
              dueDay: bill.dueDay,
              monthYear,
            },
            originalItem: bill,
          });
        }
      }

      curr.setMonth(curr.getMonth() + 1);
    }
  }

  // Ordena feed por startTime crescente
  feed.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  return feed;
}
