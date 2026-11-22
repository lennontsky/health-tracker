import {
  CreateListInput,
  CreateListItemInput,
  ListEventSummary,
  ListItemResponse,
  ListResponse,
  UpdateListInput,
  UpdateListItemInput,
} from '@health-tracker/shared';
import { and, asc, desc, eq, inArray, isNull, max, or, sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { db } from '../../db/client.js';
import { events, listItems, lists } from '../../db/schema.js';

function formatListItem(item: typeof listItems.$inferSelect): ListItemResponse {
  return {
    id: item.id,
    listId: item.listId,
    userId: item.userId,
    body: item.body,
    checked: Boolean(item.checked),
    sortOrder: item.sortOrder,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

export async function listLists(
  userId: string,
  subjectId?: string,
  options?: { eventId?: string; archived?: boolean },
): Promise<ListResponse[]> {
  const activeSubject = subjectId || userId;
  const isArchived = options?.archived ?? false;

  const visibilityCondition = or(
    eq(lists.visibility, 'public'),
    and(
      eq(lists.visibility, 'personal'),
      or(
        eq(lists.subjectId, activeSubject),
        and(isNull(lists.subjectId), eq(sql`${activeSubject}`, userId)),
      ),
    ),
  );

  const conditions = [eq(lists.userId, userId), eq(lists.isArchived, isArchived), visibilityCondition];
  if (options?.eventId) {
    conditions.push(eq(lists.eventId, options.eventId));
  }

  const userLists = await db
    .select()
    .from(lists)
    .where(and(...conditions))
    .orderBy(desc(lists.isFeatured), desc(lists.updatedAt));

  if (userLists.length === 0) {
    return [];
  }

  const listIds = userLists.map((l) => l.id);
  const items = await db
    .select()
    .from(listItems)
    .where(inArray(listItems.listId, listIds))
    .orderBy(asc(listItems.checked), asc(listItems.sortOrder), asc(listItems.createdAt));

  const itemsByListId = new Map<string, ListItemResponse[]>();
  for (const item of items) {
    const formatted = formatListItem(item);
    const existing = itemsByListId.get(item.listId) ?? [];
    existing.push(formatted);
    itemsByListId.set(item.listId, existing);
  }

  const eventIds = Array.from(
    new Set(userLists.map((l) => l.eventId).filter((id): id is string => Boolean(id))),
  );
  const eventsById = new Map<string, ListEventSummary>();

  if (eventIds.length > 0) {
    const relatedEvents = await db
      .select({
        id: events.id,
        title: events.title,
        startTime: events.startTime,
        endTime: events.endTime,
        isAllDay: events.isAllDay,
      })
      .from(events)
      .where(inArray(events.id, eventIds));

    for (const ev of relatedEvents) {
      eventsById.set(ev.id, {
        id: ev.id,
        title: ev.title,
        startTime: ev.startTime,
        endTime: ev.endTime,
        isAllDay: Boolean(ev.isAllDay),
      });
    }
  }

  return userLists.map((l) => ({
    id: l.id,
    userId: l.userId,
    category: l.category ?? null,
    subjectId: l.subjectId,
    eventId: l.eventId ?? null,
    event: l.eventId ? (eventsById.get(l.eventId) ?? null) : null,
    title: l.title,
    visibility: l.visibility as any,
    notes: l.notes,
    isFeatured: Boolean(l.isFeatured),
    isArchived: Boolean(l.isArchived),
    createdAt: l.createdAt,
    updatedAt: l.updatedAt,
    items: itemsByListId.get(l.id) ?? [],
  }));
}

export async function getListById(
  userId: string,
  listId: string,
  subjectId?: string,
): Promise<ListResponse | null> {
  const activeSubject = subjectId || userId;

  const [foundList] = await db
    .select()
    .from(lists)
    .where(and(eq(lists.id, listId), eq(lists.userId, userId)));

  if (!foundList) return null;

  if (foundList.visibility === 'personal') {
    const isOwner =
      foundList.subjectId === activeSubject ||
      (!foundList.subjectId && activeSubject === userId);
    if (!isOwner) {
      return null;
    }
  }

  let eventSummary: ListEventSummary | null = null;
  if (foundList.eventId) {
    const [foundEvent] = await db
      .select({
        id: events.id,
        title: events.title,
        startTime: events.startTime,
        endTime: events.endTime,
        isAllDay: events.isAllDay,
      })
      .from(events)
      .where(eq(events.id, foundList.eventId));

    if (foundEvent) {
      eventSummary = {
        id: foundEvent.id,
        title: foundEvent.title,
        startTime: foundEvent.startTime,
        endTime: foundEvent.endTime,
        isAllDay: Boolean(foundEvent.isAllDay),
      };
    }
  }

  const items = await db
    .select()
    .from(listItems)
    .where(eq(listItems.listId, listId))
    .orderBy(asc(listItems.checked), asc(listItems.sortOrder), asc(listItems.createdAt));

  return {
    id: foundList.id,
    userId: foundList.userId,
    category: foundList.category ?? null,
    subjectId: foundList.subjectId,
    eventId: foundList.eventId ?? null,
    event: eventSummary,
    title: foundList.title,
    visibility: foundList.visibility as any,
    notes: foundList.notes,
    isFeatured: Boolean(foundList.isFeatured),
    isArchived: Boolean(foundList.isArchived),
    createdAt: foundList.createdAt,
    updatedAt: foundList.updatedAt,
    items: items.map(formatListItem),
  };
}

export async function createList(userId: string, input: CreateListInput): Promise<ListResponse> {
  const id = randomUUID();
  const now = new Date().toISOString();
  const subjectId = input.subjectId || userId;
  const eventId = input.eventId || null;
  const category = input.category ? input.category.trim() : null;

  const isArchived = Boolean(input.isArchived);
  const isFeatured = isArchived ? false : Boolean(input.isFeatured);

  if (isFeatured) {
    const visibility = input.visibility ?? 'personal';
    const unfeatureWhere =
      visibility === 'personal'
        ? and(eq(lists.userId, userId), eq(lists.subjectId, subjectId))
        : eq(lists.userId, userId);
    await db.update(lists).set({ isFeatured: false }).where(unfeatureWhere);
  }

  await db.insert(lists).values({
    id,
    userId,
    category,
    subjectId,
    eventId,
    title: input.title,
    visibility: input.visibility ?? 'personal',
    notes: input.notes ?? '',
    isFeatured,
    isArchived,
    createdAt: now,
    updatedAt: now,
  });

  let eventSummary: ListEventSummary | null = null;
  if (eventId) {
    const [foundEvent] = await db
      .select({
        id: events.id,
        title: events.title,
        startTime: events.startTime,
        endTime: events.endTime,
        isAllDay: events.isAllDay,
      })
      .from(events)
      .where(eq(events.id, eventId));

    if (foundEvent) {
      eventSummary = {
        id: foundEvent.id,
        title: foundEvent.title,
        startTime: foundEvent.startTime,
        endTime: foundEvent.endTime,
        isAllDay: Boolean(foundEvent.isAllDay),
      };
    }
  }

  return {
    id,
    userId,
    category,
    subjectId,
    eventId,
    event: eventSummary,
    title: input.title,
    visibility: input.visibility ?? 'personal',
    notes: input.notes ?? '',
    isFeatured,
    isArchived,
    createdAt: now,
    updatedAt: now,
    items: [],
  };
}

export async function updateList(
  userId: string,
  listId: string,
  input: UpdateListInput,
  subjectId?: string,
): Promise<ListResponse | null> {
  const existing = await getListById(userId, listId, subjectId);
  if (!existing) return null;

  const now = new Date().toISOString();

  const willBeArchived = input.isArchived !== undefined ? input.isArchived : existing.isArchived;

  if (input.isFeatured === true && !willBeArchived) {
    const targetVisibility = input.visibility ?? existing.visibility;
    const targetSubjectId = input.subjectId ?? existing.subjectId ?? userId;
    const unfeatureWhere =
      targetVisibility === 'personal'
        ? and(eq(lists.userId, userId), eq(lists.subjectId, targetSubjectId))
        : eq(lists.userId, userId);
    await db.update(lists).set({ isFeatured: false }).where(unfeatureWhere);
  }

  const updateData: Partial<typeof lists.$inferInsert> = {
    updatedAt: now,
  };

  if (input.title !== undefined) updateData.title = input.title;
  if (input.category !== undefined) {
    updateData.category = input.category ? input.category.trim() : null;
  }
  if (input.visibility !== undefined) updateData.visibility = input.visibility;
  if (input.notes !== undefined) updateData.notes = input.notes;
  if (input.isArchived !== undefined) {
    updateData.isArchived = input.isArchived;
    if (input.isArchived) {
      updateData.isFeatured = false;
    }
  }
  if (input.isFeatured !== undefined) {
    updateData.isFeatured = willBeArchived ? false : input.isFeatured;
  }
  if (input.subjectId !== undefined) updateData.subjectId = input.subjectId;
  if (input.eventId !== undefined) updateData.eventId = input.eventId;

  await db
    .update(lists)
    .set(updateData)
    .where(and(eq(lists.id, listId), eq(lists.userId, userId)));

  return getListById(userId, listId, subjectId);
}

export async function deleteList(
  userId: string,
  listId: string,
  subjectId?: string,
): Promise<boolean> {
  const existing = await getListById(userId, listId, subjectId);
  if (!existing) return false;

  const deleted = await db
    .delete(lists)
    .where(and(eq(lists.id, listId), eq(lists.userId, userId)))
    .returning({ id: lists.id });

  return deleted.length > 0;
}

export async function createListItem(
  userId: string,
  listId: string,
  input: CreateListItemInput,
  subjectId?: string,
): Promise<ListItemResponse | null> {
  const targetList = await getListById(userId, listId, subjectId);
  if (!targetList) return null;

  const id = randomUUID();
  const now = new Date().toISOString();

  let sortOrder = input.sortOrder;
  if (sortOrder === undefined) {
    const [maxOrder] = await db
      .select({ max: max(listItems.sortOrder) })
      .from(listItems)
      .where(eq(listItems.listId, listId));
    sortOrder = (maxOrder?.max ?? 0) + 1;
  }

  await db.insert(listItems).values({
    id,
    listId,
    userId,
    body: input.body,
    checked: Boolean(input.checked),
    sortOrder,
    createdAt: now,
    updatedAt: now,
  });

  await db.update(lists).set({ updatedAt: now }).where(eq(lists.id, listId));

  return {
    id,
    listId,
    userId,
    body: input.body,
    checked: Boolean(input.checked),
    sortOrder,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateListItem(
  userId: string,
  listId: string,
  itemId: string,
  input: UpdateListItemInput,
  subjectId?: string,
): Promise<ListItemResponse | null> {
  const targetList = await getListById(userId, listId, subjectId);
  if (!targetList) return null;

  const [existing] = await db
    .select()
    .from(listItems)
    .where(
      and(
        eq(listItems.id, itemId),
        eq(listItems.listId, listId),
        eq(listItems.userId, userId),
      ),
    );

  if (!existing) return null;

  const now = new Date().toISOString();
  const updateData: Partial<typeof listItems.$inferInsert> = {
    updatedAt: now,
  };

  if (input.body !== undefined) updateData.body = input.body;
  if (input.checked !== undefined) {
    updateData.checked = input.checked;
    if (input.sortOrder === undefined) {
      const [maxOrder] = await db
        .select({ max: max(listItems.sortOrder) })
        .from(listItems)
        .where(eq(listItems.listId, listId));
      updateData.sortOrder = (maxOrder?.max ?? 0) + 1;
    }
  }
  if (input.sortOrder !== undefined) {
    updateData.sortOrder = input.sortOrder;
  }

  await db
    .update(listItems)
    .set(updateData)
    .where(
      and(
        eq(listItems.id, itemId),
        eq(listItems.listId, listId),
        eq(listItems.userId, userId),
      ),
    );

  await db.update(lists).set({ updatedAt: now }).where(eq(lists.id, listId));

  const [updated] = await db
    .select()
    .from(listItems)
    .where(eq(listItems.id, itemId));

  return updated ? formatListItem(updated) : null;
}

export async function deleteListItem(
  userId: string,
  listId: string,
  itemId: string,
  subjectId?: string,
): Promise<boolean> {
  const targetList = await getListById(userId, listId, subjectId);
  if (!targetList) return false;

  const deleted = await db
    .delete(listItems)
    .where(
      and(
        eq(listItems.id, itemId),
        eq(listItems.listId, listId),
        eq(listItems.userId, userId),
      ),
    )
    .returning({ id: listItems.id });

  if (deleted.length > 0) {
    await db
      .update(lists)
      .set({ updatedAt: new Date().toISOString() })
      .where(eq(lists.id, listId));
    return true;
  }

  return false;
}
