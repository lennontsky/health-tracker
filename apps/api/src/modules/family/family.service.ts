import { and, eq } from 'drizzle-orm';
import { unlink, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { db } from '../../db/client.js';
import { users, dependents } from '../../db/schema.js';
import type { MemberInput, DependentInput } from '@health-tracker/shared';
import crypto from 'node:crypto';

export const ALLOWED_AVATAR_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

import fs from 'node:fs';

const getAvatarUploadsDir = () => {
  const srcCandidate = fileURLToPath(
    new URL('../../../data/uploads/avatars', import.meta.url),
  );
  const distCandidate = fileURLToPath(
    new URL('../../data/uploads/avatars', import.meta.url),
  );
  if (fs.existsSync(srcCandidate) || fs.existsSync(fileURLToPath(new URL('../../../data', import.meta.url)))) {
    return srcCandidate;
  }
  return distCandidate;
};

const avatarUploadsDir = getAvatarUploadsDir();

export type PhotoData = { buffer: Buffer; filename: string; mimetype: string };

export async function saveAvatarPhoto(photo: PhotoData): Promise<string | null> {
  if (!ALLOWED_AVATAR_MIME_TYPES.has(photo.mimetype)) {
    return null;
  }

  const extension = extname(photo.filename) || '.jpg';
  const fileName = `${crypto.randomUUID()}${extension}`;
  const filePath = join(avatarUploadsDir, fileName);

  await writeFile(filePath, photo.buffer);

  return `/uploads/avatars/${fileName}`;
}

export async function deleteAvatarFile(avatarPath: string | null | undefined): Promise<void> {
  if (!avatarPath) return;

  const fileName = avatarPath.replace('/uploads/avatars/', '');
  const filePath = join(avatarUploadsDir, fileName);

  try {
    await unlink(filePath);
  } catch {
    // Arquivo pode não existir no disco; ignoramos silenciosamente
  }
}

export async function listMembersAndDependents(familyId: string) {
  const members = await db.query.users.findMany({
    where: eq(users.familyId, familyId),
  });
  const deps = await db.query.dependents.findMany({
    where: eq(dependents.familyId, familyId),
  });
  return { members, dependents: deps };
}

export async function createMember(familyId: string, data: MemberInput) {
  const [member] = await db
    .insert(users)
    .values({
      id: crypto.randomUUID(),
      familyId,
      name: data.name,
      role: data.role,
      avatarUrl: data.avatarUrl ?? null,
      createdAt: new Date().toISOString(),
    })
    .returning();
  return member;
}

export async function updateMember(id: string, familyId: string, data: Partial<MemberInput>) {
  const setData: Record<string, any> = {};
  if (data.name !== undefined) setData.name = data.name;
  if (data.role !== undefined) setData.role = data.role;
  if (data.avatarUrl !== undefined) setData.avatarUrl = data.avatarUrl;

  const [updated] = await db
    .update(users)
    .set(setData)
    .where(and(eq(users.id, id), eq(users.familyId, familyId)))
    .returning();
  return updated;
}

export async function updateMemberAvatar(
  id: string,
  familyId: string,
  photo: PhotoData,
) {
  const currentMember = await db.query.users.findFirst({
    where: and(eq(users.id, id), eq(users.familyId, familyId)),
  });

  if (!currentMember) return null;

  const avatarUrl = await saveAvatarPhoto(photo);
  if (!avatarUrl) return { error: 'invalid_type' as const };

  if (currentMember.avatarUrl) {
    await deleteAvatarFile(currentMember.avatarUrl);
  }

  const [updated] = await db
    .update(users)
    .set({ avatarUrl })
    .where(and(eq(users.id, id), eq(users.familyId, familyId)))
    .returning();

  return updated;
}

export async function removeMemberAvatar(id: string, familyId: string) {
  const currentMember = await db.query.users.findFirst({
    where: and(eq(users.id, id), eq(users.familyId, familyId)),
  });

  if (!currentMember) return null;

  if (currentMember.avatarUrl) {
    await deleteAvatarFile(currentMember.avatarUrl);
  }

  const [updated] = await db
    .update(users)
    .set({ avatarUrl: null })
    .where(and(eq(users.id, id), eq(users.familyId, familyId)))
    .returning();

  return updated;
}

export async function deleteMember(id: string, familyId: string) {
  const currentMember = await db.query.users.findFirst({
    where: and(eq(users.id, id), eq(users.familyId, familyId)),
  });
  if (currentMember?.avatarUrl) {
    await deleteAvatarFile(currentMember.avatarUrl);
  }

  const [deleted] = await db
    .delete(users)
    .where(and(eq(users.id, id), eq(users.familyId, familyId)))
    .returning({ id: users.id });
  return deleted;
}

export async function createDependent(familyId: string, data: DependentInput) {
  const [dep] = await db
    .insert(dependents)
    .values({
      id: crypto.randomUUID(),
      familyId,
      name: data.name,
      type: data.type,
      avatarUrl: data.avatarUrl ?? null,
      createdAt: new Date().toISOString(),
    })
    .returning();
  return dep;
}

export async function updateDependent(id: string, familyId: string, data: Partial<DependentInput>) {
  const setData: Record<string, any> = {};
  if (data.name !== undefined) setData.name = data.name;
  if (data.type !== undefined) setData.type = data.type;
  if (data.avatarUrl !== undefined) setData.avatarUrl = data.avatarUrl;

  const [updated] = await db
    .update(dependents)
    .set(setData)
    .where(and(eq(dependents.id, id), eq(dependents.familyId, familyId)))
    .returning();
  return updated;
}

export async function updateDependentAvatar(
  id: string,
  familyId: string,
  photo: PhotoData,
) {
  const currentDep = await db.query.dependents.findFirst({
    where: and(eq(dependents.id, id), eq(dependents.familyId, familyId)),
  });

  if (!currentDep) return null;

  const avatarUrl = await saveAvatarPhoto(photo);
  if (!avatarUrl) return { error: 'invalid_type' as const };

  if (currentDep.avatarUrl) {
    await deleteAvatarFile(currentDep.avatarUrl);
  }

  const [updated] = await db
    .update(dependents)
    .set({ avatarUrl })
    .where(and(eq(dependents.id, id), eq(dependents.familyId, familyId)))
    .returning();

  return updated;
}

export async function removeDependentAvatar(id: string, familyId: string) {
  const currentDep = await db.query.dependents.findFirst({
    where: and(eq(dependents.id, id), eq(dependents.familyId, familyId)),
  });

  if (!currentDep) return null;

  if (currentDep.avatarUrl) {
    await deleteAvatarFile(currentDep.avatarUrl);
  }

  const [updated] = await db
    .update(dependents)
    .set({ avatarUrl: null })
    .where(and(eq(dependents.id, id), eq(dependents.familyId, familyId)))
    .returning();

  return updated;
}

export async function deleteDependent(id: string, familyId: string) {
  const currentDep = await db.query.dependents.findFirst({
    where: and(eq(dependents.id, id), eq(dependents.familyId, familyId)),
  });
  if (currentDep?.avatarUrl) {
    await deleteAvatarFile(currentDep.avatarUrl);
  }

  const [deleted] = await db
    .delete(dependents)
    .where(and(eq(dependents.id, id), eq(dependents.familyId, familyId)))
    .returning({ id: dependents.id });
  return deleted;
}

export async function getFamilyDirectory(userId: string) {
  const currentUser = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  const familyId = currentUser?.familyId;
  let familyUsers = currentUser ? [currentUser] : [];
  let familyDeps: Array<{ id: string; name: string; type: 'child' | 'pet' }> = [];

  if (familyId) {
    const [dbUsers, dbDeps] = await Promise.all([
      db.query.users.findMany({
        where: eq(users.familyId, familyId),
      }),
      db.query.dependents.findMany({
        where: eq(dependents.familyId, familyId),
      }),
    ]);
    if (dbUsers.length > 0) {
      familyUsers = dbUsers;
    }
    familyDeps = dbDeps;
  }

  const subjectMap = new Map<string, { id: string; name: string; type: 'member' | 'child' | 'pet' }>();
  for (const u of familyUsers) {
    subjectMap.set(u.id, {
      id: u.id,
      name: u.name || 'Membro',
      type: 'member',
    });
  }
  for (const d of familyDeps) {
    subjectMap.set(d.id, {
      id: d.id,
      name: d.name,
      type: d.type as 'child' | 'pet',
    });
  }

  return {
    currentUser,
    familyId,
    familyUsers,
    familyDeps,
    subjectMap,
  };
}
