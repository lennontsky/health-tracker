import {
  type ConsumeMealPlanInput,
  type CopyWeekMealPlanInput,
  type CreateMealPlanInput,
  type UpdateMealPlanInput,
} from '@health-tracker/shared';
import { and, asc, eq, gte, inArray, lte } from 'drizzle-orm';
import { db } from '../../db/client.js';
import {
  mealItems,
  mealPlans,
  meals,
  recipeIngredients,
  recipes,
  users,
} from '../../db/schema.js';

export function addDaysToYmd(ymd: string, days: number): string {
  const [year, month, day] = ymd.split('-').map(Number);
  const d = new Date(Date.UTC(year, month - 1, day + days));
  return d.toISOString().slice(0, 10);
}

export function diffDaysYmd(startYmd: string, targetYmd: string): number {
  const [y1, m1, d1] = startYmd.split('-').map(Number);
  const [y2, m2, d2] = targetYmd.split('-').map(Number);
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((utc2 - utc1) / (1000 * 60 * 60 * 24));
}

export async function getUserFamilyScope(userId: string) {
  const currentUser = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { familyId: true },
  });

  const familyId = currentUser?.familyId || null;
  const scopeCondition = familyId
    ? eq(mealPlans.familyId, familyId)
    : eq(mealPlans.userId, userId);

  return { familyId, scopeCondition };
}

export async function listMealPlans(
  userId: string,
  startDate: string,
  endDate: string,
) {
  const { scopeCondition } = await getUserFamilyScope(userId);

  const plans = await db.query.mealPlans.findMany({
    where: and(
      scopeCondition,
      gte(mealPlans.date, startDate),
      lte(mealPlans.date, endDate),
    ),
    orderBy: [asc(mealPlans.date)],
    with: {
      recipe: {
        columns: {
          id: true,
          name: true,
          servings: true,
        },
      },
    },
  });

  return plans.map((plan) => ({
    ...plan,
    isConsumed: Boolean(plan.mealId),
  }));
}

export async function getMealPlanById(id: string, userId: string) {
  const { scopeCondition } = await getUserFamilyScope(userId);

  const plan = await db.query.mealPlans.findFirst({
    where: and(eq(mealPlans.id, id), scopeCondition),
    with: {
      recipe: {
        columns: {
          id: true,
          name: true,
          servings: true,
        },
      },
    },
  });

  if (!plan) return null;

  return {
    ...plan,
    isConsumed: Boolean(plan.mealId),
  };
}

export async function upsertMealPlan(userId: string, data: CreateMealPlanInput) {
  const { familyId, scopeCondition } = await getUserFamilyScope(userId);

  const existing = await db.query.mealPlans.findFirst({
    where: and(
      scopeCondition,
      eq(mealPlans.date, data.date),
      eq(mealPlans.slot, data.slot),
    ),
  });

  if (existing) {
    const [updated] = await db
      .update(mealPlans)
      .set({
        title: data.title,
        recipeId: data.recipeId ?? null,
        notes: data.notes ?? null,
      })
      .where(eq(mealPlans.id, existing.id))
      .returning();

    return getMealPlanById(updated.id, userId);
  }

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  const [created] = await db
    .insert(mealPlans)
    .values({
      id,
      userId,
      familyId,
      date: data.date,
      slot: data.slot,
      title: data.title,
      recipeId: data.recipeId ?? null,
      notes: data.notes ?? null,
      createdAt,
    })
    .returning();

  return getMealPlanById(created.id, userId);
}

export async function updateMealPlan(
  id: string,
  userId: string,
  data: UpdateMealPlanInput,
) {
  const { scopeCondition } = await getUserFamilyScope(userId);

  const existing = await db.query.mealPlans.findFirst({
    where: and(eq(mealPlans.id, id), scopeCondition),
  });

  if (!existing) return null;

  await db
    .update(mealPlans)
    .set({
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.recipeId !== undefined ? { recipeId: data.recipeId } : {}),
      ...(data.notes !== undefined ? { notes: data.notes } : {}),
    })
    .where(eq(mealPlans.id, id));

  return getMealPlanById(id, userId);
}

export async function deleteMealPlan(id: string, userId: string) {
  const { scopeCondition } = await getUserFamilyScope(userId);

  const existing = await db.query.mealPlans.findFirst({
    where: and(eq(mealPlans.id, id), scopeCondition),
  });

  if (!existing) return false;

  await db.delete(mealPlans).where(eq(mealPlans.id, id));
  return true;
}

export async function copyWeek(userId: string, input: CopyWeekMealPlanInput) {
  const { familyId, scopeCondition } = await getUserFamilyScope(userId);
  const sourceEndDate = addDaysToYmd(input.sourceStartDate, 6);
  const targetEndDate = addDaysToYmd(input.targetStartDate, 6);

  const sourcePlans = await db.query.mealPlans.findMany({
    where: and(
      scopeCondition,
      gte(mealPlans.date, input.sourceStartDate),
      lte(mealPlans.date, sourceEndDate),
    ),
  });

  if (sourcePlans.length === 0) {
    return [];
  }

  return db.transaction((tx) => {
    if (input.overwrite) {
      tx.delete(mealPlans)
        .where(
          and(
            scopeCondition,
            gte(mealPlans.date, input.targetStartDate),
            lte(mealPlans.date, targetEndDate),
          ),
        )
        .run();
    }

    const now = new Date().toISOString();
    const createdList: any[] = [];

    for (const source of sourcePlans) {
      const diff = diffDaysYmd(input.sourceStartDate, source.date);
      const targetDate = addDaysToYmd(input.targetStartDate, diff);

      if (!input.overwrite) {
        // Se já existe e overwrite=false, preserva o existente
        const targetExisting = tx
          .select({ id: mealPlans.id })
          .from(mealPlans)
          .where(
            and(
              scopeCondition,
              eq(mealPlans.date, targetDate),
              eq(mealPlans.slot, source.slot),
            ),
          )
          .get();

        if (targetExisting) continue;
      }

      const id = crypto.randomUUID();
      const [inserted] = tx
        .insert(mealPlans)
        .values({
          id,
          userId,
          familyId,
          date: targetDate,
          slot: source.slot,
          title: source.title,
          recipeId: source.recipeId,
          mealId: null, // Novo planejamento não foi consumido ainda
          notes: source.notes,
          createdAt: now,
        })
        .returning()
        .all();

      createdList.push(inserted);
    }

    return createdList;
  });
}

export async function consumeMealPlan(
  id: string,
  userId: string,
  input: ConsumeMealPlanInput,
) {
  const { familyId, scopeCondition } = await getUserFamilyScope(userId);

  const plan = await db.query.mealPlans.findFirst({
    where: and(eq(mealPlans.id, id), scopeCondition),
  });

  if (!plan) return null;

  return db.transaction((tx) => {
    const mealId = crypto.randomUUID();
    const todayYmd = new Date().toISOString().slice(0, 10);
    const eatenAt =
      input.eatenAt ||
      (plan.date === todayYmd
        ? new Date().toISOString()
        : `${plan.date}T12:00:00.000Z`);

    const [createdMeal] = tx
      .insert(meals)
      .values({
        id: mealId,
        userId,
        familyId,
        subjectId: input.subjectId ?? null,
        category: plan.slot,
        description: plan.title,
        tags: [],
        photoPath: null,
        eatenAt,
      })
      .returning()
      .all();

    // Se possui receita vinculada, replica seus ingredientes como itens consumidos
    if (plan.recipeId) {
      const ingredients = tx
        .select()
        .from(recipeIngredients)
        .where(eq(recipeIngredients.recipeId, plan.recipeId))
        .all();

      for (const ing of ingredients) {
        tx.insert(mealItems)
          .values({
            id: crypto.randomUUID(),
            mealId,
            recipeId: plan.recipeId,
            userId,
            name: ing.name,
            amount: ing.amount,
            unit: ing.unit,
          })
          .run();
      }
    }

    // Vincula o mealId ao plano
    tx.update(mealPlans)
      .set({ mealId })
      .where(eq(mealPlans.id, plan.id))
      .run();

    return {
      meal: createdMeal,
      plan: {
        ...plan,
        mealId,
        isConsumed: true,
      },
    };
  });
}
