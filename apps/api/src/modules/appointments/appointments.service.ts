import {
  COMMON_SPECIALTIES,
  DEFAULT_APPOINTMENT_DURATION_MINUTES,
  calculateAppointmentEndTime,
} from '@health-tracker/shared';

import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { unlink, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { db } from '../../db/client.js';
import { appointmentAttachments, appointments } from '../../db/schema.js';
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

export async function listAppointments(userId: string, status?: string, subjectId?: string) {
  const conditions = [eq(appointments.userId, userId)];
  if (status) {
    if (status === 'scheduled') {
      conditions.push(inArray(appointments.status, ['scheduled', 'draft']));
    } else {
      conditions.push(eq(appointments.status, status as any));
    }
  }
  if (subjectId) {
    conditions.push(eq(appointments.subjectId, subjectId));
  }
  if (subjectId) {
    conditions.push(eq(appointments.subjectId, subjectId));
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
  const attachmentsList = await db
    .select()
    .from(appointmentAttachments)
    .where(
      and(
        eq(appointmentAttachments.userId, userId),
        inArray(appointmentAttachments.appointmentId, appointmentIds),
      ),
    )
    .orderBy(desc(appointmentAttachments.createdAt));

  const attachmentsByAppointment = new Map<string, typeof attachmentsList>();
  for (const attachment of attachmentsList) {
    const list = attachmentsByAppointment.get(attachment.appointmentId) ?? [];
    list.push(attachment);
    attachmentsByAppointment.set(attachment.appointmentId, list);
  }

  return appointmentList.map((appointment) => ({
    ...appointment,
    attachments: attachmentsByAppointment.get(appointment.id) ?? [],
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

  return db.transaction((tx) => {
    const [appointment] = tx
      .insert(appointments)
      .values({
        id: crypto.randomUUID(),
        userId,
        subjectId: rest.subjectId ?? null,
        tagId: defaultTagId,
        specialty: rest.specialty,
        professionalName: rest.professionalName,
        appointmentAt: appointmentAtIso,
        endTime: endTimeIso,
        status: rest.status,
        preNotes: rest.preNotes ?? null,
        postNotes: rest.postNotes ?? null,
        returnDate: returnDate ? new Date(returnDate).toISOString() : null,
        createdAt: now,
      })
      .returning()
      .all();

    let returnAppointment = null;
    if (returnDate) {
      const returnAppointmentAtIso = new Date(returnDate).toISOString();
      const returnEndTimeIso = calculateAppointmentEndTime(
        returnAppointmentAtIso,
        DEFAULT_APPOINTMENT_DURATION_MINUTES,
      );

      const [created] = tx
        .insert(appointments)
        .values({
          id: crypto.randomUUID(),
          userId,
          subjectId: rest.subjectId ?? null,
          tagId: rest.tagId ?? null,
          specialty: rest.specialty,
          professionalName: rest.professionalName,
          appointmentAt: returnAppointmentAtIso,
          endTime: returnEndTimeIso,
          status: 'scheduled',
          preNotes: null,
          postNotes: null,
          returnDate: null,
          createdAt: now,
        })
        .returning()
        .all();
      returnAppointment = created;
    }


    return { appointment: { ...appointment, attachments: [] }, returnAppointment };
  });
}

export async function updateAppointment(userId: string, appointmentId: string, data: any) {
  const [current] = await db
    .select()
    .from(appointments)
    .where(
      and(
        eq(appointments.id, appointmentId),
        eq(appointments.userId, userId),
      ),
    )
    .limit(1);

  if (!current) {
    return null;
  }

  const { returnDate, ...rest } = data;
  const now = new Date().toISOString();

  const result = db.transaction((tx) => {
    const [updated] = tx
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
        preNotes: rest.preNotes,
        postNotes: rest.postNotes,
        returnDate:
          returnDate !== undefined
            ? returnDate
              ? new Date(returnDate).toISOString()
              : null
            : undefined,
      })
      .where(
        and(
          eq(appointments.id, appointmentId),
          eq(appointments.userId, userId),
        ),
      )
      .returning()
      .all();

    let returnAppointment = null;
    if (returnDate) {
      const [created] = tx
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
          preNotes: null,
          postNotes: null,
          returnDate: null,
          createdAt: now,
        })
        .returning()
        .all();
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

export async function getAppointment(userId: string, appointmentId: string) {
  const [appointment] = await db
    .select()
    .from(appointments)
    .where(
      and(
        eq(appointments.id, appointmentId),
        eq(appointments.userId, userId),
      ),
    )
    .limit(1);

  return appointment || null;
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

export async function deleteAppointment(userId: string, appointmentId: string) {
  const existingAttachments = await db
    .select()
    .from(appointmentAttachments)
    .where(
      and(
        eq(appointmentAttachments.appointmentId, appointmentId),
        eq(appointmentAttachments.userId, userId),
      ),
    );

  const [deleted] = await db
    .delete(appointments)
    .where(
      and(
        eq(appointments.id, appointmentId),
        eq(appointments.userId, userId),
      ),
    )
    .returning({ id: appointments.id });

  if (!deleted) {
    return null;
  }

  for (const attachment of existingAttachments) {
    await deleteAttachmentDiskFile(attachment.filePath);
  }

  return true;
}
