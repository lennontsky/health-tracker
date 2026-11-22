import {
  DEFAULT_HOME_WIDGET_COLUMNS,
  DEFAULT_HOME_WIDGETS,
  HOME_WIDGET_COLUMNS,
  HOME_WIDGET_IDS,
  HomeWidgetColumn,
  HomeWidgetConfig,
  HomeWidgetId,
  UserHomePreferences,
} from '@health-tracker/shared';
import { and, eq, isNull } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { db } from '../../db/client.js';
import { userPreferences } from '../../db/schema.js';

export function normalizeHomeWidgets(
  savedWidgets?: HomeWidgetConfig[] | null,
): HomeWidgetConfig[] {
  if (!Array.isArray(savedWidgets) || savedWidgets.length === 0) {
    return [...DEFAULT_HOME_WIDGETS];
  }

  const validIds = new Set<string>(HOME_WIDGET_IDS);
  const validColumns = new Set<string>(HOME_WIDGET_COLUMNS);
  const seenIds = new Set<HomeWidgetId>();
  const normalized: HomeWidgetConfig[] = [];

  // 1. Processar widgets válidos já salvos, preservando a ordem e a coluna especificadas
  const sortedSaved = [...savedWidgets].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  for (const item of sortedSaved) {
    if (item && typeof item === 'object' && validIds.has(item.id) && !seenIds.has(item.id)) {
      seenIds.add(item.id);
      const resolvedColumn: HomeWidgetColumn =
        item.column && validColumns.has(item.column)
          ? item.column
          : DEFAULT_HOME_WIDGET_COLUMNS[item.id];
      normalized.push({
        id: item.id,
        visible: Boolean(item.visible),
        order: normalized.length,
        column: resolvedColumn,
      });
    }
  }

  // 2. Mesclar widgets padrão que não estejam no conjunto salvo (novos widgets futuros)
  for (const def of DEFAULT_HOME_WIDGETS) {
    if (!seenIds.has(def.id)) {
      seenIds.add(def.id);
      normalized.push({
        id: def.id,
        visible: def.visible,
        order: normalized.length,
        column: def.column ?? DEFAULT_HOME_WIDGET_COLUMNS[def.id],
      });
    }
  }

  return normalized;
}

export async function getHomePreferences(
  userId: string,
  subjectId?: string,
): Promise<UserHomePreferences> {
  const targetSubjectId = subjectId && subjectId.trim() !== '' ? subjectId : undefined;

  const rows = await db
    .select()
    .from(userPreferences)
    .where(
      and(
        eq(userPreferences.userId, userId),
        targetSubjectId
          ? eq(userPreferences.subjectId, targetSubjectId)
          : isNull(userPreferences.subjectId),
      ),
    )
    .limit(1);

  if (rows.length === 0) {
    return {
      widgets: [...DEFAULT_HOME_WIDGETS],
    };
  }

  return {
    widgets: normalizeHomeWidgets(rows[0].homeWidgets),
  };
}

export async function saveHomePreferences(
  userId: string,
  widgets: HomeWidgetConfig[],
  subjectId?: string,
): Promise<UserHomePreferences> {
  const targetSubjectId = subjectId && subjectId.trim() !== '' ? subjectId : undefined;
  const normalizedWidgets = normalizeHomeWidgets(widgets);
  const now = new Date().toISOString();

  const existing = await db
    .select({ id: userPreferences.id })
    .from(userPreferences)
    .where(
      and(
        eq(userPreferences.userId, userId),
        targetSubjectId
          ? eq(userPreferences.subjectId, targetSubjectId)
          : isNull(userPreferences.subjectId),
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(userPreferences)
      .set({
        homeWidgets: normalizedWidgets,
        updatedAt: now,
      })
      .where(eq(userPreferences.id, existing[0].id));
  } else {
    await db.insert(userPreferences).values({
      id: randomUUID(),
      userId,
      subjectId: targetSubjectId ?? null,
      homeWidgets: normalizedWidgets,
      createdAt: now,
      updatedAt: now,
    });
  }

  return {
    widgets: normalizedWidgets,
  };
}
