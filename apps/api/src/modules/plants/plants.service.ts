import {
  type BatchLedInput,
  type BatchLedResponse,
  type CreatePlantInput,
  type CreatePlantLogInput,
  type PlantDetail,
  type PlantLog,
  type PlantLogAuthor,
  type PlantWithSummary,
  type UpdatePlantInput,
  type UpdatePlantLogInput,
} from '@health-tracker/shared';
import { and, desc, eq, inArray, ne, notInArray } from 'drizzle-orm';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { extname, join } from 'node:path';
import { db } from '../../db/client.js';
import { plantLogs, plants, users } from '../../db/schema.js';
import { ensureUploadsDir, getUploadsDir } from '../../lib/uploads.js';

export const ALLOWED_PLANT_IMAGE_TYPES = new Set([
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

const INACTIVE_PLANT_PHASES = ['harvested', 'archived'] as const;

export type PlantPhotoData = {
  buffer: Buffer;
  filename: string;
  mimetype: string;
};

export async function getUserFamilyScope(userId: string) {
  const currentUser = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { familyId: true },
  });

  const familyId = currentUser?.familyId || null;
  const plantScopeCondition = familyId
    ? eq(plants.familyId, familyId)
    : eq(plants.userId, userId);

  return { familyId, plantScopeCondition };
}

async function getAuthorMap(userIds: Array<string | null | undefined>) {
  const uniqueIds = Array.from(
    new Set(userIds.filter((id): id is string => Boolean(id))),
  );
  const authorMap = new Map<string, PlantLogAuthor>();

  if (uniqueIds.length === 0) {
    return authorMap;
  }

  const foundUsers = await db.query.users.findMany({
    where: inArray(users.id, uniqueIds),
    columns: { id: true, name: true, avatarUrl: true },
  });

  for (const u of foundUsers) {
    authorMap.set(u.id, {
      id: u.id,
      name: u.name,
      avatarUrl: u.avatarUrl ?? null,
    });
  }

  return authorMap;
}

function formatPlantLog(
  row: typeof plantLogs.$inferSelect,
  authorMap?: Map<string, PlantLogAuthor>,
): PlantLog {
  const authorId = row.createdByUserId || row.userId;
  return {
    id: row.id,
    plantId: row.plantId,
    userId: row.userId,
    familyId: row.familyId ?? null,
    createdByUserId: row.createdByUserId ?? null,
    createdByUser: authorMap?.get(authorId) ?? null,
    eventType: row.eventType,
    plantPhase: row.plantPhase,
    loggedAt: row.loggedAt,
    waterVolumeMl: row.waterVolumeMl ?? null,
    nutrientName: row.nutrientName ?? null,
    nutrientDosage: row.nutrientDosage ?? null,
    pruningAction: row.pruningAction ?? null,
    heightCm: row.heightCm ?? null,
    photoUrl: row.photoUrl ?? null,
    notes: row.notes ?? null,
    createdAt: row.createdAt,
  };
}

export async function uploadPlantPhoto(photo: PlantPhotoData) {
  if (!ALLOWED_PLANT_IMAGE_TYPES.has(photo.mimetype)) {
    return { error: 'invalid_type' as const };
  }

  const dir = await ensureUploadsDir('plants');
  const ext = EXTENSION_MAP[photo.mimetype] || extname(photo.filename) || '.jpg';
  const fileName = `${crypto.randomUUID()}${ext}`;
  const filePath = join(dir, fileName);

  await fs.promises.writeFile(filePath, photo.buffer);
  return { photoUrl: `/uploads/plants/${fileName}` };
}

export async function deletePlantPhotoFile(
  photoUrl: string | null | undefined,
): Promise<void> {
  if (!photoUrl || !photoUrl.startsWith('/uploads/plants/')) return;
  const fileName = photoUrl.replace('/uploads/plants/', '');
  if (
    !fileName ||
    fileName.includes('..') ||
    fileName.includes('/') ||
    fileName.includes('\\')
  ) {
    return;
  }

  const filePath = join(getUploadsDir('plants'), fileName);
  try {
    await fs.promises.unlink(filePath);
  } catch {
    // Arquivo pode já não existir no disco; ignoramos silenciosamente.
  }
}

async function deletePhotoIfUnreferenced(
  plantId: string,
  photoUrl: string | null | undefined,
  options?: { excludeLogId?: string; ignorePlantCover?: boolean },
): Promise<void> {
  if (!photoUrl || !photoUrl.startsWith('/uploads/plants/')) return;

  if (!options?.ignorePlantCover) {
    const plant = await db.query.plants.findFirst({
      where: and(eq(plants.id, plantId), eq(plants.coverPhotoUrl, photoUrl)),
      columns: { id: true },
    });
    if (plant) return;
  }

  const logConditions = [
    eq(plantLogs.plantId, plantId),
    eq(plantLogs.photoUrl, photoUrl),
  ];
  if (options?.excludeLogId) {
    logConditions.push(ne(plantLogs.id, options.excludeLogId));
  }

  const referencingLog = await db.query.plantLogs.findFirst({
    where: and(...logConditions),
    columns: { id: true },
  });

  if (referencingLog) return;

  await deletePlantPhotoFile(photoUrl);
}

export async function listPlants(
  userId: string,
  options?: { includeArchived?: boolean },
): Promise<PlantWithSummary[]> {
  const { plantScopeCondition } = await getUserFamilyScope(userId);
  const includeArchived = options?.includeArchived ?? false;

  const conditions = [plantScopeCondition];
  if (!includeArchived) {
    conditions.push(notInArray(plants.phase, [...INACTIVE_PLANT_PHASES]));
  }

  const plantList = await db.query.plants.findMany({
    where: and(...conditions),
    orderBy: [desc(plants.updatedAt), desc(plants.createdAt)],
  });

  if (plantList.length === 0) {
    return [];
  }

  const plantIds = plantList.map((p) => p.id);
  const allLogs = await db.query.plantLogs.findMany({
    where: inArray(plantLogs.plantId, plantIds),
    orderBy: [desc(plantLogs.loggedAt), desc(plantLogs.createdAt)],
  });

  const authorMap = await getAuthorMap(
    allLogs.map((l) => l.createdByUserId || l.userId),
  );

  const logsByPlantId = new Map<string, PlantLog[]>();
  for (const row of allLogs) {
    const formatted = formatPlantLog(row, authorMap);
    const group = logsByPlantId.get(row.plantId) ?? [];
    group.push(formatted);
    logsByPlantId.set(row.plantId, group);
  }

  return plantList.map((plant) => {
    const pLogs = logsByPlantId.get(plant.id) ?? [];
    const latestWateringLog =
      pLogs.find((l) => l.eventType === 'watering') ?? null;
    const latestNutrientLog =
      pLogs.find((l) => l.eventType === 'nutrient') ?? null;
    const latestLedLog =
      pLogs.find((l) => l.eventType === 'led_on' || l.eventType === 'led_off') ??
      null;
    const photoLogs = pLogs.filter(
      (l) => l.eventType === 'photo_update' && Boolean(l.photoUrl),
    );
    const latestPhotoLog = photoLogs[0] ?? null;
    const firstPhotoLog =
      photoLogs.length > 0 ? photoLogs[photoLogs.length - 1] : null;

    return {
      ...plant,
      latestWateringLog,
      latestNutrientLog,
      latestLedLog,
      firstPhotoLog,
      latestPhotoLog,
      logsCount: pLogs.length,
    };
  });
}

export async function getPlantById(
  userId: string,
  id: string,
): Promise<PlantDetail | null> {
  const { plantScopeCondition } = await getUserFamilyScope(userId);

  const plant = await db.query.plants.findFirst({
    where: and(eq(plants.id, id), plantScopeCondition),
  });

  if (!plant) return null;

  const rows = await db.query.plantLogs.findMany({
    where: eq(plantLogs.plantId, id),
    orderBy: [desc(plantLogs.loggedAt), desc(plantLogs.createdAt)],
  });

  const authorMap = await getAuthorMap(
    rows.map((r) => r.createdByUserId || r.userId),
  );

  return {
    ...plant,
    logs: rows.map((row) => formatPlantLog(row, authorMap)),
  };
}

export async function createPlant(userId: string, input: CreatePlantInput) {
  const { familyId } = await getUserFamilyScope(userId);
  const now = new Date().toISOString();
  const startedAt = input.startedAt
    ? new Date(input.startedAt).toISOString()
    : now;
  const phaseStartedAt = input.phaseStartedAt
    ? new Date(input.phaseStartedAt).toISOString()
    : startedAt;
  const photoperiod = input.photoperiod ?? '18/6';

  const [created] = await db
    .insert(plants)
    .values({
      id: crypto.randomUUID(),
      userId,
      familyId,
      createdByUserId: userId,
      name: input.name.trim(),
      species: input.species ?? null,
      environment: input.environment ?? 'indoor',
      startedAt,
      coverPhotoUrl: input.coverPhotoUrl ?? null,
      phase: input.phase ?? 'germination',
      phaseStartedAt,
      photoperiod,
      customPhotoperiod:
        photoperiod === 'custom' ? (input.customPhotoperiod ?? null) : null,
      ledOnTime: input.ledOnTime ?? null,
      ledOffTime: input.ledOffTime ?? null,
      notes: input.notes ?? null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return created;
}

export async function updatePlant(
  userId: string,
  id: string,
  input: UpdatePlantInput,
) {
  const { plantScopeCondition } = await getUserFamilyScope(userId);

  const existing = await db.query.plants.findFirst({
    where: and(eq(plants.id, id), plantScopeCondition),
  });

  if (!existing) return null;

  const now = new Date().toISOString();
  const updateData: Partial<typeof plants.$inferInsert> = {
    updatedAt: now,
  };

  if (input.name !== undefined) updateData.name = input.name.trim();
  if (input.species !== undefined) updateData.species = input.species;
  if (input.environment !== undefined) updateData.environment = input.environment;
  if (input.startedAt !== undefined) {
    updateData.startedAt = new Date(input.startedAt).toISOString();
  }
  if (input.coverPhotoUrl !== undefined) {
    updateData.coverPhotoUrl = input.coverPhotoUrl;
  }
  if (input.phase !== undefined) {
    updateData.phase = input.phase;
    if (
      input.phase !== existing.phase &&
      input.phaseStartedAt === undefined
    ) {
      updateData.phaseStartedAt = now;
    }
  }
  if (input.phaseStartedAt !== undefined) {
    updateData.phaseStartedAt = new Date(input.phaseStartedAt).toISOString();
  }
  if (input.photoperiod !== undefined) {
    updateData.photoperiod = input.photoperiod;
    if (input.photoperiod !== 'custom' && input.customPhotoperiod === undefined) {
      updateData.customPhotoperiod = null;
    }
  }
  if (input.customPhotoperiod !== undefined) {
    updateData.customPhotoperiod = input.customPhotoperiod;
  }
  if (input.ledOnTime !== undefined) updateData.ledOnTime = input.ledOnTime;
  if (input.ledOffTime !== undefined) updateData.ledOffTime = input.ledOffTime;
  if (input.notes !== undefined) updateData.notes = input.notes;

  const [updated] = await db
    .update(plants)
    .set(updateData)
    .where(and(eq(plants.id, id), plantScopeCondition))
    .returning();

  if (
    input.coverPhotoUrl !== undefined &&
    existing.coverPhotoUrl &&
    input.coverPhotoUrl !== existing.coverPhotoUrl
  ) {
    await deletePhotoIfUnreferenced(id, existing.coverPhotoUrl);
  }

  return updated ?? null;
}

export async function deletePlant(userId: string, id: string) {
  const { plantScopeCondition } = await getUserFamilyScope(userId);

  const existing = await db.query.plants.findFirst({
    where: and(eq(plants.id, id), plantScopeCondition),
  });

  if (!existing) return null;

  const relatedLogs = await db.query.plantLogs.findMany({
    where: eq(plantLogs.plantId, id),
    columns: { photoUrl: true },
  });

  const photoUrlsToDelete = new Set<string>();
  if (existing.coverPhotoUrl) {
    photoUrlsToDelete.add(existing.coverPhotoUrl);
  }
  for (const log of relatedLogs) {
    if (log.photoUrl) {
      photoUrlsToDelete.add(log.photoUrl);
    }
  }

  const [deleted] = await db
    .delete(plants)
    .where(and(eq(plants.id, id), plantScopeCondition))
    .returning({ id: plants.id });

  if (!deleted) return null;

  await Promise.all(
    Array.from(photoUrlsToDelete).map((url) => deletePlantPhotoFile(url)),
  );

  return deleted;
}

export async function createPlantLog(
  userId: string,
  plantId: string,
  input: CreatePlantLogInput,
): Promise<PlantLog | null> {
  const { familyId, plantScopeCondition } = await getUserFamilyScope(userId);

  const createdRow = await db.transaction(async (tx) => {
    const existingPlant = await tx.query.plants.findFirst({
      where: and(eq(plants.id, plantId), plantScopeCondition),
    });

    if (!existingPlant) return null;

    const now = new Date().toISOString();
    const loggedAt = input.loggedAt
      ? new Date(input.loggedAt).toISOString()
      : now;
    const plantPhase = input.plantPhase ?? existingPlant.phase;

    const [inserted] = await tx
      .insert(plantLogs)
      .values({
        id: crypto.randomUUID(),
        plantId,
        userId,
        familyId,
        createdByUserId: userId,
        eventType: input.eventType,
        plantPhase,
        loggedAt,
        waterVolumeMl: input.waterVolumeMl ?? null,
        nutrientName: input.nutrientName ?? null,
        nutrientDosage: input.nutrientDosage ?? null,
        pruningAction: input.pruningAction ?? null,
        heightCm: input.heightCm ?? null,
        photoUrl: input.photoUrl ?? null,
        notes: input.notes ?? null,
        createdAt: now,
      })
      .returning();

    const shouldSetCover =
      input.eventType === 'photo_update' &&
      Boolean(input.photoUrl) &&
      (Boolean(input.setAsCoverPhoto) || !existingPlant.coverPhotoUrl);

    await tx
      .update(plants)
      .set({
        updatedAt: now,
        ...(shouldSetCover ? { coverPhotoUrl: input.photoUrl } : {}),
      })
      .where(eq(plants.id, plantId));

    return inserted;
  });

  if (!createdRow) return null;

  const authorMap = await getAuthorMap([userId]);
  return formatPlantLog(createdRow, authorMap);
}

export async function updatePlantLog(
  userId: string,
  plantId: string,
  logId: string,
  input: UpdatePlantLogInput,
): Promise<PlantLog | null> {
  const { plantScopeCondition } = await getUserFamilyScope(userId);

  const result = await db.transaction(async (tx) => {
    const existingPlant = await tx.query.plants.findFirst({
      where: and(eq(plants.id, plantId), plantScopeCondition),
    });

    if (!existingPlant) return null;

    const existingLog = await tx.query.plantLogs.findFirst({
      where: and(eq(plantLogs.id, logId), eq(plantLogs.plantId, plantId)),
    });

    if (!existingLog) return null;

    const now = new Date().toISOString();
    const updateValues: Partial<typeof plantLogs.$inferInsert> = {};

    if (input.eventType !== undefined) updateValues.eventType = input.eventType;
    if (input.plantPhase !== undefined) {
      updateValues.plantPhase = input.plantPhase;
    }
    if (input.loggedAt !== undefined) {
      updateValues.loggedAt = new Date(input.loggedAt).toISOString();
    }
    if (input.waterVolumeMl !== undefined) {
      updateValues.waterVolumeMl = input.waterVolumeMl;
    }
    if (input.nutrientName !== undefined) {
      updateValues.nutrientName = input.nutrientName;
    }
    if (input.nutrientDosage !== undefined) {
      updateValues.nutrientDosage = input.nutrientDosage;
    }
    if (input.pruningAction !== undefined) {
      updateValues.pruningAction = input.pruningAction;
    }
    if (input.heightCm !== undefined) updateValues.heightCm = input.heightCm;
    if (input.photoUrl !== undefined) updateValues.photoUrl = input.photoUrl;
    if (input.notes !== undefined) updateValues.notes = input.notes;

    let updatedRow = existingLog;
    if (Object.keys(updateValues).length > 0) {
      const [row] = await tx
        .update(plantLogs)
        .set(updateValues)
        .where(and(eq(plantLogs.id, logId), eq(plantLogs.plantId, plantId)))
        .returning();
      if (row) updatedRow = row;
    }

    const nextPhotoUrl =
      input.photoUrl !== undefined ? input.photoUrl : existingLog.photoUrl;
    const shouldPromoteCover = Boolean(input.setAsCoverPhoto && nextPhotoUrl);

    await tx
      .update(plants)
      .set({
        updatedAt: now,
        ...(shouldPromoteCover ? { coverPhotoUrl: nextPhotoUrl } : {}),
      })
      .where(eq(plants.id, plantId));

    return { updatedRow, oldPhotoUrl: existingLog.photoUrl };
  });

  if (!result) return null;

  if (
    input.photoUrl !== undefined &&
    result.oldPhotoUrl &&
    input.photoUrl !== result.oldPhotoUrl
  ) {
    await deletePhotoIfUnreferenced(plantId, result.oldPhotoUrl, {
      excludeLogId: logId,
    });
  }

  const authorMap = await getAuthorMap([
    result.updatedRow.createdByUserId || result.updatedRow.userId,
  ]);
  return formatPlantLog(result.updatedRow, authorMap);
}

export async function deletePlantLog(
  userId: string,
  plantId: string,
  logId: string,
) {
  const { plantScopeCondition } = await getUserFamilyScope(userId);

  const deletedRow = await db.transaction(async (tx) => {
    const existingPlant = await tx.query.plants.findFirst({
      where: and(eq(plants.id, plantId), plantScopeCondition),
      columns: { id: true },
    });

    if (!existingPlant) return null;

    const [deleted] = await tx
      .delete(plantLogs)
      .where(and(eq(plantLogs.id, logId), eq(plantLogs.plantId, plantId)))
      .returning();

    if (!deleted) return null;

    await tx
      .update(plants)
      .set({ updatedAt: new Date().toISOString() })
      .where(eq(plants.id, plantId));

    return deleted;
  });

  if (!deletedRow) return null;

  if (deletedRow.photoUrl) {
    await deletePhotoIfUnreferenced(plantId, deletedRow.photoUrl);
  }

  return deletedRow;
}

export async function batchToggleLed(
  userId: string,
  input: BatchLedInput,
): Promise<BatchLedResponse> {
  const { familyId, plantScopeCondition } = await getUserFamilyScope(userId);
  const now = new Date().toISOString();
  const loggedAt = input.loggedAt
    ? new Date(input.loggedAt).toISOString()
    : now;

  const insertedRows = await db.transaction(async (tx) => {
    const conditions = [
      plantScopeCondition,
      eq(plants.environment, 'indoor'),
      notInArray(plants.phase, [...INACTIVE_PLANT_PHASES]),
    ];

    if (input.plantIds && input.plantIds.length > 0) {
      conditions.push(inArray(plants.id, input.plantIds));
    }

    const targetPlants = await tx.query.plants.findMany({
      where: and(...conditions),
      columns: { id: true, phase: true },
    });

    if (targetPlants.length === 0) {
      return [];
    }

    const valuesToInsert = targetPlants.map((plant) => ({
      id: crypto.randomUUID(),
      plantId: plant.id,
      userId,
      familyId,
      createdByUserId: userId,
      eventType: input.action,
      plantPhase: plant.phase,
      loggedAt,
      waterVolumeMl: null,
      nutrientName: null,
      nutrientDosage: null,
      pruningAction: null,
      heightCm: null,
      photoUrl: null,
      notes: input.notes ?? null,
      createdAt: now,
    }));

    const inserted = await tx
      .insert(plantLogs)
      .values(valuesToInsert)
      .returning();

    await tx
      .update(plants)
      .set({ updatedAt: now })
      .where(
        inArray(
          plants.id,
          targetPlants.map((p) => p.id),
        ),
      );

    return inserted;
  });

  const authorMap = await getAuthorMap([userId]);
  return {
    action: input.action,
    loggedAt,
    updatedCount: insertedRows.length,
    logs: insertedRows.map((row) => formatPlantLog(row, authorMap)),
  };
}
