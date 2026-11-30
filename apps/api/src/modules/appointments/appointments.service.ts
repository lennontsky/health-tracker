import {
  COMMON_SPECIALTIES,
  DEFAULT_APPOINTMENT_DURATION_MINUTES,
  calculateAppointmentEndTime,
  getAppointmentPrepTemplate,
  type AppointmentPrepItemInput,
  type AppointmentPrepSection,
  type AppointmentPrepSectionInput,
  type AppointmentPrepSummary,
  type UpdateAppointmentPrepItemInput,
  type UpdateAppointmentPrepSectionInput,
} from '@health-tracker/shared';

import { and, asc, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm';
import { unlink, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { db } from '../../db/client.js';
import {
  appointmentAttachments,
  appointmentPrepItems,
  appointmentPrepSections,
  appointments,
} from '../../db/schema.js';
import { getUploadsDir, ensureUploadsDir } from '../../lib/uploads.js';

const ALLOWED_ATTACHMENT_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const appointmentsUploadDir = getUploadsDir('appointments');

async function saveAttachmentFile(
  part: { buffer: Buffer; filename: string; mimetype: string },
) {
  if (!ALLOWED_ATTACHMENT_TYPES.has(part.mimetype)) {
    return null;
  }

  const uploadDir = await ensureUploadsDir('appointments');
  const extension = extname(part.filename) || (part.mimetype === 'application/pdf' ? '.pdf' : '.jpg');
  const uniqueName = `${crypto.randomUUID()}${extension}`;
  const diskPath = join(uploadDir, uniqueName);

  await writeFile(diskPath, part.buffer);

  return {
    filePath: `/uploads/appointments/${uniqueName}`,
    fileSize: part.buffer.byteLength,
  };
}

async function deleteAttachmentDiskFile(filePath: string | null) {
  if (!filePath) return;

  const uploadDir = getUploadsDir('appointments');
  const fileName = filePath.replace('/uploads/appointments/', '');
  const diskPath = join(uploadDir, fileName);

  try {
    await unlink(diskPath);
  } catch {
    // Silently ignore if physical file doesn't exist
  }
}

export async function listSpecialties(userId: string) {
  const userAppointments = await db
    .select({ specialty: appointments.specialty })
    .from(appointments)
    .where(eq(appointments.userId, userId));

  const userSpecialties = userAppointments
    .map((a) => a.specialty?.trim())
    .filter(Boolean) as string[];

  const allSpecialties = Array.from(
    new Set([...COMMON_SPECIALTIES, ...userSpecialties]),
  ).sort((a, b) => a.localeCompare(b, 'pt-BR'));

  return allSpecialties;
}

export function buildAppointmentVisibilityCondition(userId: string, subjectId?: string) {
  const activeSubject = subjectId || userId;
  return or(
    eq(appointments.visibility, 'public'),
    and(
      eq(appointments.visibility, 'personal'),
      or(
        eq(appointments.subjectId, activeSubject),
        and(isNull(appointments.subjectId), eq(sql`${activeSubject}`, userId)),
      ),
    ),
  );
}

export const EMPTY_PREP_SUMMARY: AppointmentPrepSummary = {
  totalItems: 0,
  checkedItems: 0,
  sectionCount: 0,
};

export async function getPrepSummariesByAppointmentIds(
  userId: string,
  appointmentIds: string[],
): Promise<Map<string, AppointmentPrepSummary>> {
  const summaries = new Map<string, AppointmentPrepSummary>();
  if (appointmentIds.length === 0) {
    return summaries;
  }

  const [sections, items] = await Promise.all([
    db
      .select({
        appointmentId: appointmentPrepSections.appointmentId,
      })
      .from(appointmentPrepSections)
      .where(
        and(
          eq(appointmentPrepSections.userId, userId),
          inArray(appointmentPrepSections.appointmentId, appointmentIds),
        ),
      ),
    db
      .select({
        appointmentId: appointmentPrepItems.appointmentId,
        isChecked: appointmentPrepItems.isChecked,
      })
      .from(appointmentPrepItems)
      .where(
        and(
          eq(appointmentPrepItems.userId, userId),
          inArray(appointmentPrepItems.appointmentId, appointmentIds),
        ),
      ),
  ]);

  for (const section of sections) {
    const current = summaries.get(section.appointmentId) ?? { ...EMPTY_PREP_SUMMARY };
    current.sectionCount += 1;
    summaries.set(section.appointmentId, current);
  }

  for (const item of items) {
    const current = summaries.get(item.appointmentId) ?? { ...EMPTY_PREP_SUMMARY };
    current.totalItems += 1;
    if (item.isChecked) {
      current.checkedItems += 1;
    }
    summaries.set(item.appointmentId, current);
  }

  return summaries;
}

export async function listAppointments(userId: string, status?: string, subjectId?: string) {
  const conditions = [
    eq(appointments.userId, userId),
    buildAppointmentVisibilityCondition(userId, subjectId),
  ];
  if (status) {
    if (status === 'scheduled') {
      conditions.push(inArray(appointments.status, ['scheduled', 'draft']));
    } else {
      conditions.push(eq(appointments.status, status as any));
    }
  }

  const appointmentList = await db.query.appointments.findMany({
    where: and(...conditions),
    with: {
      tag: true,
    },
    orderBy: [asc(appointments.appointmentAt)],
  });

  if (appointmentList.length === 0) {
    return [];
  }

  const appointmentIds = appointmentList.map((a) => a.id);
  const [attachmentsList, prepSummaries] = await Promise.all([
    db
      .select()
      .from(appointmentAttachments)
      .where(
        and(
          eq(appointmentAttachments.userId, userId),
          inArray(appointmentAttachments.appointmentId, appointmentIds),
        ),
      )
      .orderBy(desc(appointmentAttachments.createdAt)),
    getPrepSummariesByAppointmentIds(userId, appointmentIds),
  ]);

  const attachmentsByAppointment = new Map<string, typeof attachmentsList>();
  for (const attachment of attachmentsList) {
    const list = attachmentsByAppointment.get(attachment.appointmentId) ?? [];
    list.push(attachment);
    attachmentsByAppointment.set(attachment.appointmentId, list);
  }

  return appointmentList.map((appointment) => ({
    ...appointment,
    attachments: attachmentsByAppointment.get(appointment.id) ?? [],
    prepSummary: prepSummaries.get(appointment.id) ?? { ...EMPTY_PREP_SUMMARY },
  }));
}

export async function createAppointment(userId: string, data: any) {
  const { returnDate, ...rest } = data;
  const now = new Date().toISOString();
  const defaultTagId = rest.tagId ?? '00000000-0000-4000-a000-000000000001';

  const appointmentAtIso = new Date(rest.appointmentAt).toISOString();
  const endTimeIso = rest.endTime
    ? new Date(rest.endTime).toISOString()
    : calculateAppointmentEndTime(appointmentAtIso, DEFAULT_APPOINTMENT_DURATION_MINUTES);

  return await db.transaction(async (tx) => {
    const recurrenceRuleStr = rest.recurrence ? JSON.stringify(rest.recurrence) : null;
    const isRecurringBool = Boolean(rest.recurrence || rest.isRecurring);
    const [appointment] = await tx
      .insert(appointments)
      .values({
        id: crypto.randomUUID(),
        userId,
        subjectId: rest.subjectId ?? userId,
        tagId: defaultTagId,
        specialty: rest.specialty,
        professionalName: rest.professionalName,
        appointmentAt: appointmentAtIso,
        endTime: endTimeIso,
        status: rest.status,
        visibility: rest.visibility ?? 'personal',
        preNotes: rest.preNotes ?? null,
        postNotes: rest.postNotes ?? null,
        returnDate: returnDate ? new Date(returnDate).toISOString() : null,
        recurrenceRule: recurrenceRuleStr,
        isRecurring: isRecurringBool,
        recurringAppointmentId: rest.recurringAppointmentId ?? null,
        createdAt: now,
      })
      .returning();

    let returnAppointment = null;
    if (returnDate) {
      const returnAppointmentAtIso = new Date(returnDate).toISOString();
      const returnEndTimeIso = calculateAppointmentEndTime(
        returnAppointmentAtIso,
        DEFAULT_APPOINTMENT_DURATION_MINUTES,
      );

      const [created] = await tx
        .insert(appointments)
        .values({
          id: crypto.randomUUID(),
          userId,
          subjectId: rest.subjectId ?? userId,
          tagId: rest.tagId ?? null,
          specialty: rest.specialty,
          professionalName: rest.professionalName,
          appointmentAt: returnAppointmentAtIso,
          endTime: returnEndTimeIso,
          status: 'scheduled',
          visibility: rest.visibility ?? 'personal',
          preNotes: null,
          postNotes: null,
          returnDate: null,
          createdAt: now,
        })
        .returning();
      returnAppointment = created;
    }


    return { appointment: { ...appointment, attachments: [] }, returnAppointment };
  });
}

export async function updateAppointment(userId: string, appointmentId: string, data: any) {
  const cleanId = appointmentId.replace(/_occ_\d+$/, '');
  const [current] = await db
    .select()
    .from(appointments)
    .where(
      and(
        eq(appointments.id, cleanId),
        eq(appointments.userId, userId),
      ),
    )
    .limit(1);

  if (!current) {
    return null;
  }

  const targetId = (data.scope === 'all' || !data.scope)
    ? (current.recurringAppointmentId || current.id)
    : cleanId;

  const { returnDate, ...rest } = data;
  const now = new Date().toISOString();

  const recurrenceRuleVal = rest.recurrence !== undefined
    ? (rest.recurrence ? JSON.stringify(rest.recurrence) : null)
    : undefined;
  const isRecurringVal = rest.recurrence !== undefined
    ? Boolean(rest.recurrence)
    : (rest.isRecurring !== undefined ? rest.isRecurring : undefined);

  const result = await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(appointments)
      .set({
        specialty: rest.specialty,
        professionalName: rest.professionalName,
        subjectId: rest.subjectId !== undefined ? rest.subjectId : undefined,
        tagId: rest.tagId !== undefined ? rest.tagId : undefined,
        appointmentAt: rest.appointmentAt
          ? new Date(rest.appointmentAt).toISOString()
          : undefined,
        endTime:
          rest.endTime !== undefined
            ? rest.endTime
              ? new Date(rest.endTime).toISOString()
              : null
            : undefined,
        status: rest.status,
        visibility: rest.visibility !== undefined ? rest.visibility : undefined,
        preNotes: rest.preNotes,
        postNotes: rest.postNotes,
        recurrenceRule: recurrenceRuleVal,
        isRecurring: isRecurringVal,
        returnDate:
          returnDate !== undefined
            ? returnDate
              ? new Date(returnDate).toISOString()
              : null
            : undefined,
      })
      .where(
        and(
          eq(appointments.id, targetId),
          eq(appointments.userId, userId),
        ),
      )
      .returning();

    let returnAppointment = null;
    if (returnDate) {
      const [created] = await tx
        .insert(appointments)
        .values({
          id: crypto.randomUUID(),
          userId,
          subjectId: rest.subjectId ?? current.subjectId,
          tagId: rest.tagId ?? current.tagId,
          specialty: rest.specialty ?? current.specialty,
          professionalName: rest.professionalName ?? current.professionalName,
          appointmentAt: new Date(returnDate).toISOString(),
          status: 'scheduled',
          visibility: rest.visibility ?? current.visibility ?? 'personal',
          preNotes: null,
          postNotes: null,
          returnDate: null,
          createdAt: now,
        })
        .returning();
      returnAppointment = created;
    }

    return { appointment: updated, returnAppointment };
  });

  const attachmentsList = await db
    .select()
    .from(appointmentAttachments)
    .where(
      and(
        eq(appointmentAttachments.userId, userId),
        eq(appointmentAttachments.appointmentId, result.appointment.id),
      ),
    )
    .orderBy(desc(appointmentAttachments.createdAt));

  return {
    ...result,
    appointment: {
      ...result.appointment,
      attachments: attachmentsList,
    },
  };
}

export async function getAppointment(userId: string, appointmentId: string, subjectId?: string) {
  const cleanId = appointmentId.replace(/_occ_\d+$/, '');
  const [appointment] = await db
    .select()
    .from(appointments)
    .where(
      and(
        eq(appointments.id, cleanId),
        eq(appointments.userId, userId),
        ...(subjectId ? [buildAppointmentVisibilityCondition(userId, subjectId)] : []),
      ),
    )
    .limit(1);

  return appointment || null;
}

async function listPrepSectionsWithItems(
  userId: string,
  appointmentId: string,
): Promise<AppointmentPrepSection[]> {
  const [sections, items] = await Promise.all([
    db
      .select()
      .from(appointmentPrepSections)
      .where(
        and(
          eq(appointmentPrepSections.userId, userId),
          eq(appointmentPrepSections.appointmentId, appointmentId),
        ),
      )
      .orderBy(asc(appointmentPrepSections.position), asc(appointmentPrepSections.createdAt)),
    db
      .select()
      .from(appointmentPrepItems)
      .where(
        and(
          eq(appointmentPrepItems.userId, userId),
          eq(appointmentPrepItems.appointmentId, appointmentId),
        ),
      )
      .orderBy(asc(appointmentPrepItems.position), asc(appointmentPrepItems.createdAt)),
  ]);

  const itemsBySection = new Map<string, typeof items>();
  for (const item of items) {
    const list = itemsBySection.get(item.sectionId) ?? [];
    list.push(item);
    itemsBySection.set(item.sectionId, list);
  }

  return sections.map((section) => ({
    ...section,
    items: itemsBySection.get(section.id) ?? [],
  }));
}

export async function getAppointmentDetail(
  userId: string,
  appointmentId: string,
  subjectId?: string,
) {
  const appointment = await getAppointment(userId, appointmentId, subjectId);
  if (!appointment) {
    return null;
  }

  const [attachmentsList, prepSections] = await Promise.all([
    db
      .select()
      .from(appointmentAttachments)
      .where(
        and(
          eq(appointmentAttachments.userId, userId),
          eq(appointmentAttachments.appointmentId, appointment.id),
        ),
      )
      .orderBy(desc(appointmentAttachments.createdAt)),
    listPrepSectionsWithItems(userId, appointment.id),
  ]);

  let totalItems = 0;
  let checkedItems = 0;
  for (const section of prepSections) {
    totalItems += section.items.length;
    checkedItems += section.items.filter((item) => item.isChecked).length;
  }

  return {
    ...appointment,
    attachments: attachmentsList,
    prepSections,
    prepSummary: {
      totalItems,
      checkedItems,
      sectionCount: prepSections.length,
    },
  };
}

export async function createPrepSection(
  userId: string,
  appointmentId: string,
  input: AppointmentPrepSectionInput,
) {
  const appointment = await getAppointment(userId, appointmentId);
  if (!appointment) {
    return null;
  }

  const existing = await db
    .select({ position: appointmentPrepSections.position })
    .from(appointmentPrepSections)
    .where(
      and(
        eq(appointmentPrepSections.userId, userId),
        eq(appointmentPrepSections.appointmentId, appointment.id),
      ),
    );

  const nextPosition =
    existing.length > 0 ? Math.max(...existing.map((s) => s.position)) + 1 : 0;
  const now = new Date().toISOString();

  const [created] = await db
    .insert(appointmentPrepSections)
    .values({
      id: crypto.randomUUID(),
      appointmentId: appointment.id,
      userId,
      title: input.title.trim(),
      position: nextPosition,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return {
    ...created,
    items: [],
  };
}

export async function applyPrepTemplate(
  userId: string,
  appointmentId: string,
  specialtyOverride?: string,
) {
  const appointment = await getAppointment(userId, appointmentId);
  if (!appointment) {
    return null;
  }

  const templateTitles = getAppointmentPrepTemplate(
    specialtyOverride ?? appointment.specialty,
  );

  const existing = await db
    .select({
      title: appointmentPrepSections.title,
      position: appointmentPrepSections.position,
    })
    .from(appointmentPrepSections)
    .where(
      and(
        eq(appointmentPrepSections.userId, userId),
        eq(appointmentPrepSections.appointmentId, appointment.id),
      ),
    );

  const existingTitles = new Set(existing.map((s) => s.title.trim().toLowerCase()));
  let nextPosition =
    existing.length > 0 ? Math.max(...existing.map((s) => s.position)) + 1 : 0;
  const now = new Date().toISOString();

  const toInsert = templateTitles
    .filter((title) => !existingTitles.has(title.trim().toLowerCase()))
    .map((title) => ({
      id: crypto.randomUUID(),
      appointmentId: appointment.id,
      userId,
      title,
      position: nextPosition++,
      createdAt: now,
      updatedAt: now,
    }));

  if (toInsert.length > 0) {
    await db.insert(appointmentPrepSections).values(toInsert);
  }

  return listPrepSectionsWithItems(userId, appointment.id);
}

export async function updatePrepSection(
  userId: string,
  appointmentId: string,
  sectionId: string,
  input: UpdateAppointmentPrepSectionInput,
) {
  const cleanId = appointmentId.replace(/_occ_\d+$/, '');
  const now = new Date().toISOString();

  const [updated] = await db
    .update(appointmentPrepSections)
    .set({
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.position !== undefined ? { position: input.position } : {}),
      updatedAt: now,
    })
    .where(
      and(
        eq(appointmentPrepSections.id, sectionId),
        eq(appointmentPrepSections.appointmentId, cleanId),
        eq(appointmentPrepSections.userId, userId),
      ),
    )
    .returning();

  if (!updated) {
    return null;
  }

  const items = await db
    .select()
    .from(appointmentPrepItems)
    .where(
      and(
        eq(appointmentPrepItems.sectionId, updated.id),
        eq(appointmentPrepItems.userId, userId),
      ),
    )
    .orderBy(asc(appointmentPrepItems.position), asc(appointmentPrepItems.createdAt));

  return {
    ...updated,
    items,
  };
}

export async function deletePrepSection(
  userId: string,
  appointmentId: string,
  sectionId: string,
) {
  const cleanId = appointmentId.replace(/_occ_\d+$/, '');
  const deleted = await db
    .delete(appointmentPrepSections)
    .where(
      and(
        eq(appointmentPrepSections.id, sectionId),
        eq(appointmentPrepSections.appointmentId, cleanId),
        eq(appointmentPrepSections.userId, userId),
      ),
    )
    .returning({ id: appointmentPrepSections.id });

  return deleted.length > 0;
}

export async function createPrepItem(
  userId: string,
  appointmentId: string,
  sectionId: string,
  input: AppointmentPrepItemInput,
) {
  const cleanId = appointmentId.replace(/_occ_\d+$/, '');
  const [section] = await db
    .select({ id: appointmentPrepSections.id })
    .from(appointmentPrepSections)
    .where(
      and(
        eq(appointmentPrepSections.id, sectionId),
        eq(appointmentPrepSections.appointmentId, cleanId),
        eq(appointmentPrepSections.userId, userId),
      ),
    )
    .limit(1);

  if (!section) {
    return null;
  }

  let position = input.position;
  if (position === undefined) {
    const existing = await db
      .select({ position: appointmentPrepItems.position })
      .from(appointmentPrepItems)
      .where(
        and(
          eq(appointmentPrepItems.sectionId, section.id),
          eq(appointmentPrepItems.userId, userId),
        ),
      );
    position = existing.length > 0 ? Math.max(...existing.map((i) => i.position)) + 1 : 0;
  }

  const now = new Date().toISOString();
  const normalizedNote = input.note && input.note.trim() ? input.note.trim() : null;

  const [created] = await db
    .insert(appointmentPrepItems)
    .values({
      id: crypto.randomUUID(),
      sectionId: section.id,
      appointmentId: cleanId,
      userId,
      label: input.label.trim(),
      note: normalizedNote,
      isChecked: input.isChecked ?? false,
      position,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return created;
}

export async function updatePrepItem(
  userId: string,
  appointmentId: string,
  itemId: string,
  input: UpdateAppointmentPrepItemInput,
) {
  const cleanId = appointmentId.replace(/_occ_\d+$/, '');

  if (input.sectionId !== undefined) {
    const [targetSection] = await db
      .select({ id: appointmentPrepSections.id })
      .from(appointmentPrepSections)
      .where(
        and(
          eq(appointmentPrepSections.id, input.sectionId),
          eq(appointmentPrepSections.appointmentId, cleanId),
          eq(appointmentPrepSections.userId, userId),
        ),
      )
      .limit(1);

    if (!targetSection) {
      return null;
    }
  }

  const now = new Date().toISOString();
  const normalizedNote =
    input.note !== undefined
      ? input.note && input.note.trim()
        ? input.note.trim()
        : null
      : undefined;

  const [updated] = await db
    .update(appointmentPrepItems)
    .set({
      ...(input.label !== undefined ? { label: input.label.trim() } : {}),
      ...(normalizedNote !== undefined ? { note: normalizedNote } : {}),
      ...(input.isChecked !== undefined ? { isChecked: input.isChecked } : {}),
      ...(input.position !== undefined ? { position: input.position } : {}),
      ...(input.sectionId !== undefined ? { sectionId: input.sectionId } : {}),
      updatedAt: now,
    })
    .where(
      and(
        eq(appointmentPrepItems.id, itemId),
        eq(appointmentPrepItems.appointmentId, cleanId),
        eq(appointmentPrepItems.userId, userId),
      ),
    )
    .returning();

  return updated || null;
}

export async function deletePrepItem(
  userId: string,
  appointmentId: string,
  itemId: string,
) {
  const cleanId = appointmentId.replace(/_occ_\d+$/, '');
  const deleted = await db
    .delete(appointmentPrepItems)
    .where(
      and(
        eq(appointmentPrepItems.id, itemId),
        eq(appointmentPrepItems.appointmentId, cleanId),
        eq(appointmentPrepItems.userId, userId),
      ),
    )
    .returning({ id: appointmentPrepItems.id });

  return deleted.length > 0;
}

export async function createAttachments(
  userId: string,
  appointmentId: string,
  filesToSave: { buffer: Buffer; filename: string; mimetype: string }[],
  fields: { category: string; fileName?: string; expiresAt?: string }
) {
  let expiresAt: string | null = null;
  if (fields.expiresAt) {
    const dateParsed = new Date(fields.expiresAt);
    if (!isNaN(dateParsed.getTime())) {
      expiresAt = dateParsed.toISOString();
    }
  }

  const createdAttachments = [];
  const now = new Date().toISOString();

  for (const file of filesToSave) {
    const saved = await saveAttachmentFile(file);
    if (!saved) {
      return { error: 'Invalid file type', mimetype: file.mimetype };
    }

    const [attachment] = await db
      .insert(appointmentAttachments)
      .values({
        id: crypto.randomUUID(),
        appointmentId,
        userId,
        fileName: fields.fileName || file.filename,
        filePath: saved.filePath,
        fileType: file.mimetype,
        fileSize: saved.fileSize,
        category: fields.category as any,
        expiresAt,
        createdAt: now,
      })
      .returning();

    createdAttachments.push(attachment);
  }

  return { attachments: createdAttachments };
}

export async function deleteAttachment(userId: string, appointmentId: string, attachmentId: string) {
  const [attachment] = await db
    .select()
    .from(appointmentAttachments)
    .where(
      and(
        eq(appointmentAttachments.id, attachmentId),
        eq(appointmentAttachments.appointmentId, appointmentId),
        eq(appointmentAttachments.userId, userId),
      ),
    )
    .limit(1);

  if (!attachment) {
    return null;
  }

  await db
    .delete(appointmentAttachments)
    .where(eq(appointmentAttachments.id, attachment.id));

  await deleteAttachmentDiskFile(attachment.filePath);

  return true;
}

export async function deleteAppointment(
  userId: string,
  appointmentId: string,
  scope?: string,
  from?: string,
) {
  const cleanId = appointmentId.replace(/_occ_\d+$/, '');
  const existing = await db.query.appointments.findFirst({
    where: and(eq(appointments.id, cleanId), eq(appointments.userId, userId)),
  });

  if (!existing) {
    return null;
  }

  const masterId = existing.recurringAppointmentId || existing.id;

  if (scope === 'all' || !scope) {
    const existingAttachments = await db
      .select()
      .from(appointmentAttachments)
      .where(
        and(
          or(
            eq(appointmentAttachments.appointmentId, masterId),
            eq(appointmentAttachments.appointmentId, cleanId),
          ),
          eq(appointmentAttachments.userId, userId),
        ),
      );

    await db
      .delete(appointments)
      .where(
        and(
          eq(appointments.userId, userId),
          or(
            eq(appointments.id, masterId),
            eq(appointments.recurringAppointmentId, masterId),
          ),
        ),
      );

    for (const attachment of existingAttachments) {
      await deleteAttachmentDiskFile(attachment.filePath);
    }

    return true;
  }

  if (scope === 'future' && from) {
    const fromDateStr = from.slice(0, 10);
    const masterDateStr = existing.appointmentAt.slice(0, 10);

    if (fromDateStr <= masterDateStr) {
      return deleteAppointment(userId, masterId, 'all');
    }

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
          .update(appointments)
          .set({
            recurrenceRule: JSON.stringify(rule),
          })
          .where(and(eq(appointments.id, masterId), eq(appointments.userId, userId)));

        return true;
      } catch (err) {
        console.error('Falha ao processar recurrenceRule ao excluir consulta scope future:', err);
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
          .update(appointments)
          .set({
            recurrenceRule: JSON.stringify(rule),
          })
          .where(and(eq(appointments.id, masterId), eq(appointments.userId, userId)));

        return true;
      } catch (err) {
        console.error('Falha ao processar recurrenceRule ao excluir consulta scope this:', err);
      }
    }
  }

  return true;
}
