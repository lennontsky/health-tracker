import { and, asc, eq, gte, lte } from 'drizzle-orm';
import crypto from 'node:crypto';
import { db } from '../../db/client.js';
import { appointments, events, tags, users } from '../../db/schema.js';
import type { EventInput, UpdateEventInput } from '@health-tracker/shared';
import * as tagsService from '../tags/tags.service.js';

async function getUserFamilyId(userId: string) {
  const currentUser = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });
  return currentUser?.familyId || null;
}

export async function listEvents(userId: string, filters?: { startDate?: string; endDate?: string; subjectId?: string }) {
  const conditions = [eq(events.userId, userId)];

  if (filters?.startDate) {
    conditions.push(gte(events.endTime, filters.startDate));
  }
  if (filters?.endDate) {
    conditions.push(lte(events.startTime, filters.endDate));
  }
  if (filters?.subjectId) {
    conditions.push(eq(events.subjectId, filters.subjectId));
  }

  const result = await db.query.events.findMany({
    where: and(...conditions),
    with: {
      tag: true,
    },
    orderBy: [asc(events.startTime)],
  });

  return result;
}

export async function getEventById(userId: string, id: string) {
  const event = await db.query.events.findFirst({
    where: and(eq(events.id, id), eq(events.userId, userId)),
    with: {
      tag: true,
    },
  });

  return event || null;
}

export async function createEvent(userId: string, data: EventInput) {
  const now = new Date().toISOString();
  const familyId = await getUserFamilyId(userId);

  // Verifica se a tag associada é a tag do sistema "Saúde"
  let isHealthTag = false;
  let selectedTag = null;
  if (data.tagId) {
    selectedTag = await tagsService.getTagById(userId, data.tagId);
    if (selectedTag && selectedTag.name.toLowerCase() === 'saúde') {
      isHealthTag = true;
    }
  }

  // Regra de integração: Se a tag for "Saúde", cria diretamente uma Consulta Médica (appointment) agendada
  // sem duplicar em events, para que exista unicamente na aba Consultas e no Calendário!
  if (isHealthTag) {
    const [apt] = db
      .insert(appointments)
      .values({
        id: crypto.randomUUID(),
        userId,
        familyId,
        createdByUserId: userId,
        subjectId: data.subjectId ?? null,
        tagId: data.tagId ?? null,
        specialty: data.title.trim(),
        professionalName: data.location ? data.location.trim() : 'A definir',
        appointmentAt: new Date(data.startTime).toISOString(),
        endTime: new Date(data.endTime).toISOString(),
        status: 'scheduled',
        preNotes: data.description ?? null,
        postNotes: null,
        returnDate: null,
        createdAt: now,
      })
      .returning()
      .all();

    return {
      event: {
        id: apt.id,
        userId: apt.userId,
        familyId: apt.familyId,
        createdByUserId: apt.createdByUserId,
        subjectId: apt.subjectId,
        tagId: apt.tagId,
        title: `${apt.specialty}${apt.professionalName && apt.professionalName !== 'A definir' ? ` - ${apt.professionalName}` : ''}`,
        description: apt.preNotes,
        location: apt.professionalName !== 'A definir' ? apt.professionalName : null,
        startTime: apt.appointmentAt,
        endTime: new Date(new Date(apt.appointmentAt).getTime() + 60 * 60 * 1000).toISOString(),
        isAllDay: false,
        createdAt: apt.createdAt,
        tag: selectedTag,
      },
      appointment: apt,
    };
  }

  // Para eventos comuns (outras tags ou sem tag): cria normalmente na tabela events
  const [event] = db
    .insert(events)
    .values({
      id: crypto.randomUUID(),
      userId,
      familyId,
      createdByUserId: userId,
      subjectId: data.subjectId ?? null,
      tagId: data.tagId ?? null,
      title: data.title.trim(),
      description: data.description ?? null,
      location: data.location ?? null,
      startTime: new Date(data.startTime).toISOString(),
      endTime: new Date(data.endTime).toISOString(),
      isAllDay: data.isAllDay ?? false,
      createdAt: now,
    })
    .returning()
    .all();

  return {
    event: {
      ...event,
      tag: selectedTag,
    },
  };
}

export async function updateEvent(userId: string, id: string, data: UpdateEventInput) {
  const existing = await getEventById(userId, id);
  if (!existing) return null;

  const [updated] = await db
    .update(events)
    .set({
      title: data.title !== undefined ? data.title.trim() : undefined,
      description: data.description !== undefined ? data.description : undefined,
      location: data.location !== undefined ? data.location : undefined,
      startTime: data.startTime ? new Date(data.startTime).toISOString() : undefined,
      endTime: data.endTime ? new Date(data.endTime).toISOString() : undefined,
      isAllDay: data.isAllDay !== undefined ? data.isAllDay : undefined,
      tagId: data.tagId !== undefined ? data.tagId : undefined,
      subjectId: data.subjectId !== undefined ? data.subjectId : undefined,
    })
    .where(and(eq(events.id, id), eq(events.userId, userId)))
    .returning();

  if (!updated) return null;

  return getEventById(userId, id);
}

export async function deleteEvent(userId: string, id: string) {
  const [deleted] = await db
    .delete(events)
    .where(and(eq(events.id, id), eq(events.userId, userId)))
    .returning({ id: events.id });

  return deleted || null;
}
