import { and, eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { users, dependents } from '../../db/schema.js';
import type { MemberInput, DependentInput } from '@health-tracker/shared';
import crypto from 'node:crypto';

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
      createdAt: new Date().toISOString(),
    })
    .returning();
  return member;
}

export async function updateMember(id: string, familyId: string, data: Partial<MemberInput>) {
  const [updated] = await db
    .update(users)
    .set({
      name: data.name,
      role: data.role,
    })
    .where(and(eq(users.id, id), eq(users.familyId, familyId)))
    .returning();
  return updated;
}

export async function deleteMember(id: string, familyId: string) {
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
      createdAt: new Date().toISOString(),
    })
    .returning();
  return dep;
}

export async function updateDependent(id: string, familyId: string, data: Partial<DependentInput>) {
  const [updated] = await db
    .update(dependents)
    .set({
      name: data.name,
      type: data.type,
    })
    .where(and(eq(dependents.id, id), eq(dependents.familyId, familyId)))
    .returning();
  return updated;
}

export async function deleteDependent(id: string, familyId: string) {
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
