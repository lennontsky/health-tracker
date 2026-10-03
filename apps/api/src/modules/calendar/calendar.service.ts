import { and, asc, eq, gte, lte } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { appointments, events } from '../../db/schema.js';
import type { CalendarFeedItem } from '@health-tracker/shared';

export async function getCalendarFeed(
  userId: string,
  filters: { startDate?: string; endDate?: string; subjectId?: string }
): Promise<CalendarFeedItem[]> {
  const eventConditions = [eq(events.userId, userId)];
  const appointmentConditions = [eq(appointments.userId, userId)];

  if (filters.startDate) {
    eventConditions.push(gte(events.endTime, filters.startDate));
    appointmentConditions.push(gte(appointments.appointmentAt, filters.startDate));
  }
  if (filters.endDate) {
    eventConditions.push(lte(events.startTime, filters.endDate));
    appointmentConditions.push(lte(appointments.appointmentAt, filters.endDate));
  }
  if (filters.subjectId) {
    eventConditions.push(eq(events.subjectId, filters.subjectId));
    appointmentConditions.push(eq(appointments.subjectId, filters.subjectId));
  }

  const [eventsList, appointmentsList] = await Promise.all([
    db.query.events.findMany({
      where: and(...eventConditions),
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

  for (const ev of eventsList) {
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
        createdAt: ev.createdAt,
      },
    });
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
