import { and, asc, eq, gte, inArray, lte, or } from 'drizzle-orm';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { extname, join } from 'node:path';
import { db } from '../../db/client.js';
import { appointments, eventReactions, events, lists, tags, users } from '../../db/schema.js';
import {
  EXERCISE_CATEGORIES,
  type ActivityReactionItem,
  type ActivityWeeklyFrequency,
  type EventInput,
  type PolaroidActivityPost,
  type UpdateEventInput,
  type WeeklyDayStatus,
} from '@health-tracker/shared';
import * as tagsService from '../tags/tags.service.js';
import { getFamilyDirectory } from '../family/family.service.js';
import { expandRecurringEvent } from '../calendar/calendar.service.js';
import { getUploadsDir, ensureUploadsDir } from '../../lib/uploads.js';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const EXTENSION_MAP: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

export const eventUploadsDir = getUploadsDir('events');

export async function uploadEventPhoto(photo: { buffer: Buffer; filename: string; mimetype: string }) {
  if (!ALLOWED_IMAGE_TYPES.has(photo.mimetype)) {
    return { error: 'invalid_type' as const };
  }

  const dir = await ensureUploadsDir('events');
  const ext = EXTENSION_MAP[photo.mimetype] || extname(photo.filename) || '.jpg';
  const fileName = `${crypto.randomUUID()}${ext}`;
  const filePath = join(dir, fileName);

  await fs.promises.writeFile(filePath, photo.buffer);
  return { photoUrl: `/uploads/events/${fileName}` };
}

export async function deleteEventPhotoFile(photoUrl: string | null | undefined): Promise<void> {
  if (!photoUrl || !photoUrl.startsWith('/uploads/events/')) return;
  const fileName = photoUrl.replace('/uploads/events/', '');
  if (!fileName) return;
  const filePath = join(eventUploadsDir, fileName);
  try {
    await fs.promises.unlink(filePath);
  } catch {
    // Arquivo pode já não existir no disco; ignora silenciosamente
  }
}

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
  const { familyUsers } = await getFamilyDirectory(userId);
  const allowedUserIds = familyUsers.length > 0 ? familyUsers.map((u) => u.id) : [userId];

  const event = await db.query.events.findFirst({
    where: and(eq(events.id, id), inArray(events.userId, allowedUserIds)),
    with: {
      tag: true,
    },
  });

  if (!event) return null;

  return {
    ...event,
    isRecurring: Boolean(event.isRecurring),
    recurrence: event.recurrenceRule ? JSON.parse(event.recurrenceRule) : null,
  };
}

export async function createEvent(userId: string, data: EventInput) {
  const now = new Date().toISOString();
  const familyId = await getUserFamilyId(userId);

  // Verifica se a tag associada Ã© a tag do sistema "SaÃºde"
  let isHealthTag = false;
  let selectedTag = null;
  if (data.tagId) {
    selectedTag = await tagsService.getTagById(userId, data.tagId);
    if (selectedTag && selectedTag.name.toLowerCase() === 'saúde') {
      isHealthTag = true;
    }
  }

  // Regra de integraÃ§Ã£o: Se a tag for "SaÃºde", cria diretamente uma Consulta MÃ©dica (appointment) agendada
  // sem duplicar em events, para que exista unicamente na aba Consultas e no CalendÃ¡rio!
  if (isHealthTag) {
    const [apt] = await db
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
      .returning();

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

  const isRecur = Boolean(data.recurrence);
  const recurrenceRule = data.recurrence ? JSON.stringify(data.recurrence) : null;

  // Para eventos comuns (outras tags ou sem tag): cria normalmente na tabela events
  const [event] = await db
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
      recurrenceRule,
      isRecurring: isRecur,
      recurringEventId: data.recurringEventId ?? null,
      activityCategoryId: data.activityCategoryId ?? null,
      durationMinutes: data.durationMinutes ?? null,
      photoUrl: data.photoUrl ?? null,
      emoji: data.emoji ?? null,
      createdAt: now,
    })
    .returning();

  return {
    event: {
      ...event,
      isRecurring: Boolean(event.isRecurring),
      recurrence: event.recurrenceRule ? JSON.parse(event.recurrenceRule) : null,
      tag: selectedTag,
    },
  };
}

export async function updateEvent(userId: string, id: string, data: UpdateEventInput) {
  const cleanId = id.replace(/_occ_\d+$/, '');
  const existing = await getEventById(userId, cleanId);
  if (!existing) return null;

  const targetId = (data.scope === 'all' || !data.scope)
    ? (existing.recurringEventId || existing.id)
    : cleanId;

  const updateValues: Record<string, any> = {
    title: data.title !== undefined ? data.title.trim() : undefined,
    description: data.description !== undefined ? data.description : undefined,
    location: data.location !== undefined ? data.location : undefined,
    startTime: data.startTime ? new Date(data.startTime).toISOString() : undefined,
    endTime: data.endTime ? new Date(data.endTime).toISOString() : undefined,
    isAllDay: data.isAllDay !== undefined ? data.isAllDay : undefined,
    tagId: data.tagId !== undefined ? data.tagId : undefined,
    subjectId: data.subjectId !== undefined ? data.subjectId : undefined,
  };

  if (data.activityCategoryId !== undefined) {
    updateValues.activityCategoryId = data.activityCategoryId;
  }
  if (data.durationMinutes !== undefined) {
    updateValues.durationMinutes = data.durationMinutes;
  }
  if (data.photoUrl !== undefined) {
    updateValues.photoUrl = data.photoUrl;
    if (existing.photoUrl && data.photoUrl !== existing.photoUrl) {
      await deleteEventPhotoFile(existing.photoUrl);
    }
  }
  if (data.emoji !== undefined) {
    updateValues.emoji = data.emoji;
  }

  if (data.recurrence !== undefined) {
    updateValues.recurrenceRule = data.recurrence ? JSON.stringify(data.recurrence) : null;
    updateValues.isRecurring = Boolean(data.recurrence);
  }

  const [updated] = await db
    .update(events)
    .set(updateValues)
    .where(eq(events.id, targetId))
    .returning();

  if (!updated) return null;

  return getEventById(userId, targetId);
}

export async function deleteEvent(userId: string, id: string, scope?: string, from?: string) {
  const { familyUsers } = await getFamilyDirectory(userId);
  const allowedUserIds = familyUsers.length > 0 ? familyUsers.map((u) => u.id) : [userId];

  const cleanId = id.replace(/_occ_\d+$/, '');
  const existing = await db.query.events.findFirst({
    where: and(eq(events.id, cleanId), inArray(events.userId, allowedUserIds)),
  });
  if (!existing) return null;

  const masterId = existing.recurringEventId || existing.id;

  if (scope === 'all' || !scope) {
    if (existing.photoUrl) {
      await deleteEventPhotoFile(existing.photoUrl);
    }
    await db
      .update(lists)
      .set({ isArchived: true, isFeatured: false })
      .where(or(eq(lists.eventId, masterId), eq(lists.eventId, cleanId)));
    await db
      .delete(events)
      .where(or(eq(events.id, masterId), eq(events.recurringEventId, masterId)));
    return { id: cleanId };
  }

  if (scope === 'future' && from) {
    const fromDateStr = from.slice(0, 10);
    const masterDateStr = existing.startTime.slice(0, 10);

    // Se excluindo da data inicial do master ou antes, exclui toda a série
    if (fromDateStr <= masterDateStr) {
      if (existing.photoUrl) {
        await deleteEventPhotoFile(existing.photoUrl);
      }
      await db
        .update(lists)
        .set({ isArchived: true, isFeatured: false })
        .where(or(eq(lists.eventId, masterId), eq(lists.eventId, cleanId)));
      await db
        .delete(events)
        .where(or(eq(events.id, masterId), eq(events.recurringEventId, masterId)));
      return { id: cleanId };
    }

    // Caso contrÃ¡rio, trunca o evento recorrente atÃ© o dia anterior Ã  ocorrÃªncia excluÃ­da
    if (existing.recurrenceRule) {
      try {
        const rule = JSON.parse(existing.recurrenceRule);
        const [y, m, d] = fromDateStr.split('-').map(Number);
        const dt = new Date(Date.UTC(y, m - 1, d));
        dt.setUTCDate(dt.getUTCDate() - 1);
        const untilStr = dt.toISOString().slice(0, 10);

        rule.endType = 'until';
        rule.until = untilStr;

        await db
          .update(events)
          .set({
            recurrenceRule: JSON.stringify(rule),
          })
          .where(eq(events.id, masterId));

        return { id: cleanId };
      } catch (err) {
        console.error('Falha ao processar recurrenceRule ao excluir escopo future:', err);
      }
    }
  }

  if (scope === 'this' && from) {
    const fromDateStr = from.slice(0, 10);
    if (existing.recurrenceRule) {
      try {
        const rule = JSON.parse(existing.recurrenceRule);
        const exceptions = Array.isArray(rule.exceptions) ? rule.exceptions : [];
        if (!exceptions.includes(fromDateStr)) {
          exceptions.push(fromDateStr);
        }
        rule.exceptions = exceptions;

        await db
          .update(events)
          .set({
            recurrenceRule: JSON.stringify(rule),
          })
          .where(eq(events.id, masterId));

        return { id: cleanId };
      } catch (err) {
        console.error('Falha ao registrar exceÃ§Ã£o de recorrÃªncia ao excluir escopo this:', err);
      }
    }
  }

  const [deleted] = await db
    .delete(events)
    .where(and(eq(events.id, cleanId), eq(events.userId, userId)))
    .returning({ id: events.id });

  return deleted || null;
}

// ---------------------------------------------------------------------------
// ReaÃ§Ãµes a Eventos e Atividades FÃ­sicas (Issue #161)
// ---------------------------------------------------------------------------

export async function addEventReaction(
  userId: string,
  eventId: string,
  emoji: string,
) {
  // Verifica se o evento existe
  const event = await db.query.events.findFirst({
    where: eq(events.id, eventId),
  });
  if (!event) return null;

  // Verifica se o usuÃ¡rio jÃ¡ reagiu com este emoji para este evento
  const existing = await db.query.eventReactions.findFirst({
    where: and(
      eq(eventReactions.eventId, eventId),
      eq(eventReactions.userId, userId),
      eq(eventReactions.emoji, emoji),
    ),
  });

  if (existing) {
    return existing;
  }

  const newId = crypto.randomUUID();
  const now = new Date().toISOString();

  const [inserted] = await db
    .insert(eventReactions)
    .values({
      id: newId,
      eventId,
      userId,
      emoji,
      createdAt: now,
    })
    .returning();

  return inserted;
}

export async function removeEventReaction(
  userId: string,
  eventId: string,
  emoji: string,
) {
  const [deleted] = await db
    .delete(eventReactions)
    .where(
      and(
        eq(eventReactions.eventId, eventId),
        eq(eventReactions.userId, userId),
        eq(eventReactions.emoji, emoji),
      ),
    )
    .returning();

  return deleted || null;
}

export async function getPhysicalActivitiesFeed(
  userId: string,
  _subjectId?: string,
): Promise<PolaroidActivityPost[]> {
  const { familyId, familyUsers, familyDeps } = await getFamilyDirectory(userId);
  const familyUserIds = familyUsers.map((u) => u.id);
  const familyDepIds = familyDeps.map((d) => d.id);
  const userMap = new Map(familyUsers.map((u) => [u.id, u]));
  const depMap = new Map(familyDeps.map((d) => [d.id, d]));

  // Busca todos os eventos onde a tag é "Exercício" (ou activityCategoryId não nulo)
  const allEvents = await db.query.events.findMany({
    with: {
      tag: true,
      reactions: {
        with: {
          user: true,
        },
      },
    },
    orderBy: [asc(events.startTime)],
  });

  // Filtra eventos que pertencem ao escopo familiar (familyId, membros ou dependentes) e são de exercício
  const filteredEvents = allEvents.filter((ev) => {
    const matchesFamilyId = Boolean(familyId && ev.familyId && ev.familyId === familyId);
    const matchesFamilyUser =
      familyUserIds.length > 0 ? familyUserIds.includes(ev.userId) : ev.userId === userId;
    const matchesFamilySubject = Boolean(
      ev.subjectId &&
        (familyUserIds.includes(ev.subjectId) || familyDepIds.includes(ev.subjectId)),
    );

    const isFromFamily = matchesFamilyId || matchesFamilyUser || matchesFamilySubject;
    if (!isFromFamily) return false;

    const tagName = ev.tag?.name
      ?.trim()
      ?.toLowerCase()
      ?.normalize('NFD')
      ?.replace(/[\u0300-\u036f]/g, '');
    const isExercise = tagName === 'exercicio' || Boolean(ev.activityCategoryId);
    return isExercise;
  });

  // Mapeia para PolaroidActivityPost preservando o autor real da postagem
  const posts: PolaroidActivityPost[] = filteredEvents.map((ev) => {
    const user = userMap.get(ev.createdByUserId || ev.userId) || userMap.get(ev.userId);
    const subject = ev.subjectId ? (userMap.get(ev.subjectId) || depMap.get(ev.subjectId)) : null;

    const catObj = ev.activityCategoryId
      ? EXERCISE_CATEGORIES.find((c) => c.id === ev.activityCategoryId)
      : null;

    const formattedReactions: ActivityReactionItem[] = (ev.reactions || []).map((r: any) => ({
      id: r.id,
      eventId: r.eventId,
      userId: r.userId,
      userName: r.user?.name || 'Membro',
      userAvatarUrl: r.user?.avatarUrl || null,
      emoji: r.emoji,
      createdAt: r.createdAt,
    }));

    let parsedRecurrence = null;
    if (ev.recurrenceRule) {
      try {
        parsedRecurrence = JSON.parse(ev.recurrenceRule);
      } catch {
        parsedRecurrence = null;
      }
    }

    return {
      id: ev.id,
      eventId: ev.id,
      userId: ev.userId,
      userName: user?.name || 'Membro',
      userAvatarUrl: user?.avatarUrl || null,
      subjectId: ev.subjectId || null,
      subjectName: subject?.name || null,
      subjectAvatarUrl: (subject as any)?.avatarUrl || null,
      title: ev.title,
      description: ev.description || null,
      location: ev.location || null,
      activityCategoryId: ev.activityCategoryId || null,
      activityCategoryLabel: catObj?.label || ev.activityCategoryId || null,
      durationMinutes: ev.durationMinutes || null,
      photoUrl: ev.photoUrl || null,
      startTime: ev.startTime,
      endTime: ev.endTime,
      isAllDay: Boolean(ev.isAllDay),
      isRecurring: Boolean(ev.isRecurring),
      recurrence: parsedRecurrence,
      createdAt: ev.createdAt,
      reactions: formattedReactions,
    };
  });

  // Ordena por startTime decrescente (mais recentes primeiro)
  posts.sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
  return posts;
}

export async function getWeeklyPhysicalActivityFrequency(
  userId: string,
  referenceDateStr?: string,
  subjectId?: string,
): Promise<ActivityWeeklyFrequency> {
  const refDate = referenceDateStr ? new Date(referenceDateStr) : new Date();

  // Encontra o domingo anterior (inÃ­cio da semana)
  const startOfWeek = new Date(refDate);
  const currentDayOfWeek = startOfWeek.getDay(); // 0 = Domingo
  startOfWeek.setDate(startOfWeek.getDate() - currentDayOfWeek);
  startOfWeek.setHours(0, 0, 0, 0);

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(endOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);

  // Calcula o nÃºmero da semana no ano
  const tempDate = new Date(refDate.getTime());
  tempDate.setHours(0, 0, 0, 0);
  tempDate.setDate(tempDate.getDate() + 3 - ((tempDate.getDay() + 6) % 7));
  const week1 = new Date(tempDate.getFullYear(), 0, 4);
  const weekNumber = 1 + Math.round(((tempDate.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);

  const posts = await getPhysicalActivitiesFeed(userId, subjectId);

  // Mapeia os 7 dias da semana
  const dayLabels = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  const todayStr = new Date().toISOString().slice(0, 10);

  // Busca todos os eventos recorrentes de exercÃ­cio da famÃ­lia para expandir ocorrÃªncias na semana
  const { familyUsers } = await getFamilyDirectory(userId);
  const familyUserIds = familyUsers.map((u) => u.id);

  const recurringExerciseEvents = await db.query.events.findMany({
    where: and(
      inArray(events.userId, familyUserIds.length > 0 ? familyUserIds : [userId]),
      eq(events.isRecurring, true),
    ),
    with: {
      tag: true,
    },
  });

  // Filtra apenas os que sÃ£o tag 'ExercÃ­cio' ou possuem categoria de exercÃ­cio
  const recurringExercises = recurringExerciseEvents.filter((ev) => {
    if (subjectId && ev.subjectId && ev.subjectId !== subjectId) return false;
    const tagName = ev.tag?.name?.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return tagName === 'exercicio' || Boolean(ev.activityCategoryId);
  });

  // Expande as ocorrÃªncias da semana de todos os treinos recorrentes
  const expandedScheduledOccurrences = recurringExercises.flatMap((ev) =>
    expandRecurringEvent(ev, startOfWeek, endOfWeek)
  );

  const days: WeeklyDayStatus[] = [];

  for (let i = 0; i < 7; i++) {
    const dayDate = new Date(startOfWeek);
    dayDate.setDate(dayDate.getDate() + i);
    const dayDateStr = dayDate.toISOString().slice(0, 10);

    // 1. Verifica se houve treino concluÃ­do/registrado nesta data
    const completedPost = posts.find((p) => p.startTime.slice(0, 10) === dayDateStr);

    // 2. Verifica se havia treino agendado/recorrente previsto para este dia
    const scheduledOcc = expandedScheduledOccurrences.find((occ) => occ.startTime.slice(0, 10) === dayDateStr);
    const scheduledPost = posts.find((p) => p.startTime.slice(0, 10) === dayDateStr && p.isRecurring);

    let status: WeeklyDayStatus['status'] = 'none';
    let eventId: string | null = null;
    let eventTitle: string | null = null;

    if (completedPost) {
      status = 'completed';
      eventId = completedPost.id;
      eventTitle = completedPost.title;
    } else {
      const isExpected = Boolean(scheduledOcc || scheduledPost);
      const isPast = dayDateStr < todayStr;

      if (isExpected) {
        if (isPast) {
          status = 'missed';
          eventId = scheduledOcc?.id || null;
          eventTitle = scheduledOcc?.title || 'Treino previsto';
        } else {
          status = 'scheduled';
          eventId = scheduledOcc?.id || null;
          eventTitle = scheduledOcc?.title || 'Treino previsto';
        }
      } else {
        status = 'none';
      }
    }

    days.push({
      date: dayDateStr,
      dayOfWeek: i,
      dayLabel: dayLabels[i],
      status,
      eventId,
      eventTitle,
    });
  }

  return {
    weekNumber,
    weekLabel: `Semana ${weekNumber}`,
    startDate: startOfWeek.toISOString().slice(0, 10),
    endDate: endOfWeek.toISOString().slice(0, 10),
    days,
  };
}

