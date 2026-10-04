import {
  CreateListInput,
  CreateListItemInput,
  ListItemResponse,
  ListResponse,
  UpdateListInput,
  UpdateListItemInput,
} from '@health-tracker/shared';
import { and, asc, desc, eq, max } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { db } from '../../db/client.js';
import { listItems, lists } from '../../db/schema.js';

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

export async function listLists(userId: string): Promise<ListResponse[]> {
  const userLists = await db
    .select()
    .from(lists)
    .where(eq(lists.userId, userId))
    .orderBy(desc(lists.isFeatured), desc(lists.updatedAt));

  const items = await db
    .select()
    .from(listItems)
    .where(eq(listItems.userId, userId))
    .orderBy(asc(listItems.checked), asc(listItems.sortOrder), asc(listItems.createdAt));

  const itemsByListId = new Map<string, ListItemResponse[]>();
  for (const item of items) {
    const formatted = formatListItem(item);
    const existing = itemsByListId.get(item.listId) ?? [];
    existing.push(formatted);
    itemsByListId.set(item.listId, existing);
  }

  return userLists.map((l) => ({
    id: l.id,
    userId: l.userId,
    title: l.title,
    visibility: l.visibility as any,
    notes: l.notes,
    isFeatured: Boolean(l.isFeatured),
    createdAt: l.createdAt,
    updatedAt: l.updatedAt,
    items: itemsByListId.get(l.id) ?? [],
  }));
}

export async function getListById(userId: string, listId: string): Promise<ListResponse | null> {
  const [foundList] = await db
    .select()
    .from(lists)
    .where(and(eq(lists.id, listId), eq(lists.userId, userId)));

  if (!foundList) return null;

  const items = await db
    .select()
    .from(listItems)
    .where(and(eq(listItems.listId, listId), eq(listItems.userId, userId)))
    .orderBy(asc(listItems.checked), asc(listItems.sortOrder), asc(listItems.createdAt));

  return {
    id: foundList.id,
    userId: foundList.userId,
    title: foundList.title,
    visibility: foundList.visibility as any,
    notes: foundList.notes,
    isFeatured: Boolean(foundList.isFeatured),
    createdAt: foundList.createdAt,
    updatedAt: foundList.updatedAt,
    items: items.map(formatListItem),
  };
}

export async function createList(userId: string, input: CreateListInput): Promise<ListResponse> {
  const id = randomUUID();
  const now = new Date().toISOString();

  if (input.isFeatured) {
    await db.update(lists).set({ isFeatured: false }).where(eq(lists.userId, userId));
  }

  await db.insert(lists).values({
    id,
    userId,
    title: input.title,
    visibility: input.visibility ?? 'personal',
    notes: input.notes ?? '',
    isFeatured: Boolean(input.isFeatured),
    createdAt: now,
    updatedAt: now,
  });

  return {
    id,
    userId,
    title: input.title,
    visibility: input.visibility ?? 'personal',
    notes: input.notes ?? '',
    isFeatured: Boolean(input.isFeatured),
    createdAt: now,
    updatedAt: now,
    items: [],
  };
}

export async function updateList(
  userId: string,
  listId: string,
  input: UpdateListInput,
): Promise<ListResponse | null> {
  const existing = await getListById(userId, listId);
  if (!existing) return null;

  const now = new Date().toISOString();

  if (input.isFeatured === true) {
    await db.update(lists).set({ isFeatured: false }).where(eq(lists.userId, userId));
  }

  const updateData: Partial<typeof lists.$inferInsert> = {
    updatedAt: now,
  };

  if (input.title !== undefined) updateData.title = input.title;
  if (input.visibility !== undefined) updateData.visibility = input.visibility;
  if (input.notes !== undefined) updateData.notes = input.notes;
  if (input.isFeatured !== undefined) updateData.isFeatured = input.isFeatured;

  await db
    .update(lists)
    .set(updateData)
    .where(and(eq(lists.id, listId), eq(lists.userId, userId)));

  return getListById(userId, listId);
}

export async function deleteList(userId: string, listId: string): Promise<boolean> {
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
): Promise<ListItemResponse | null> {
  const targetList = await getListById(userId, listId);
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
): Promise<ListItemResponse | null> {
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
): Promise<boolean> {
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
