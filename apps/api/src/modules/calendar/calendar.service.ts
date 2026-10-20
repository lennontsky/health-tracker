import { and, asc, eq, gte, lte, or } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { appointments, events } from '../../db/schema.js';
import type { CalendarFeedItem } from '@health-tracker/shared';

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

  const appointmentConditions = [eq(appointments.userId, userId)];
  if (filters.startDate) {
    appointmentConditions.push(gte(appointments.appointmentAt, filters.startDate));
  }
  if (filters.endDate) {
    appointmentConditions.push(lte(appointments.appointmentAt, filters.endDate));
  }
  if (filters.subjectId) {
    appointmentConditions.push(eq(appointments.subjectId, filters.subjectId));
  }

  const [eventsList, appointmentsList] = await Promise.all([
    db.query.events.findMany({
      where: whereEventCondition,
      with: {
        tag: true,
      },
      orderBy: [asc(events.startTime)],
    }),
    db.query.appointments.findMany({
      where: and(...appointmentConditions),
      with: {
        tag: true,
        attachments: true,
      },
      orderBy: [asc(appointments.appointmentAt)],
    }),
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
          isSystem: Boolean(ev.tag.isSystem),
          createdAt: ev.tag.createdAt,
        } : null,
        subjectId: ev.subjectId,
        activityCategoryId: ev.activityCategoryId ?? null,
        durationMinutes: ev.durationMinutes ?? null,
        photoUrl: ev.photoUrl ?? null,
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
            isSystem: Boolean(ev.tag.isSystem),
            createdAt: ev.tag.createdAt,
          } : null,
          activityCategoryId: ev.activityCategoryId ?? null,
          durationMinutes: ev.durationMinutes ?? null,
          photoUrl: ev.photoUrl ?? null,
          createdAt: ev.createdAt,
          isRecurring: Boolean(ev.isRecurring),
          recurringEventId: ev.recurringEventId,
          recurrence: ev.recurrenceRule ? JSON.parse(ev.recurrenceRule) : null,
        },
      });
    }
  }

  for (const apt of appointmentsList) {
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
        createdAt: apt.createdAt,
      },
    });
  }

  // Ordena feed por startTime crescente
  feed.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  return feed;
}
