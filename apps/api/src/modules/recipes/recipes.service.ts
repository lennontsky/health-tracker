import { and, desc, eq } from 'drizzle-orm';
import type { CreateRecipeInput, UpdateRecipeInput } from '@health-tracker/shared';
import { db } from '../../db/client.js';
import { recipeIngredients, recipes } from '../../db/schema.js';

export async function listRecipes(userId: string) {
  const userRecipes = await db.query.recipes.findMany({
    where: eq(recipes.userId, userId),
    orderBy: desc(recipes.createdAt),
    with: {
      ingredients: true,
    },
  });

  return userRecipes;
}

export async function getRecipeById(id: string, userId: string) {
  const recipe = await db.query.recipes.findFirst({
    where: and(eq(recipes.id, id), eq(recipes.userId, userId)),
    with: {
      ingredients: true,
    },
  });

  return recipe ?? null;
}

export async function createRecipe(userId: string, input: CreateRecipeInput) {
  const recipeId = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  return await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(recipes)
      .values({
        id: recipeId,
        userId,
        name: input.name,
        description: input.description ?? null,
        instructions: input.instructions ?? null,
        servings: input.servings ?? 1,
        createdAt,
      })
      .returning();

    const ingredientValues = input.ingredients.map((ing) => ({
      id: ing.id ?? crypto.randomUUID(),
      recipeId,
      name: ing.name,
      amount: ing.amount,
      unit: ing.unit,
    }));

    const insertedIngredients = await tx
      .insert(recipeIngredients)
      .values(ingredientValues)
      .returning();

    return {
      ...created,
      ingredients: insertedIngredients,
    };
  });
}

export async function updateRecipe(id: string, userId: string, input: UpdateRecipeInput) {
  const existing = await getRecipeById(id, userId);
  if (!existing) {
    return null;
  }

  return await db.transaction(async (tx) => {
    const updateData: Record<string, any> = {};
    if (input.name !== undefined) updateData.name = input.name;
    if (input.description !== undefined) updateData.description = input.description;
    if (input.instructions !== undefined) updateData.instructions = input.instructions;
    if (input.servings !== undefined) updateData.servings = input.servings;

    let updatedRecipe = existing;
    if (Object.keys(updateData).length > 0) {
      const [rec] = await tx
        .update(recipes)
        .set(updateData)
        .where(and(eq(recipes.id, id), eq(recipes.userId, userId)))
        .returning();
      updatedRecipe = rec as any;
    }

    let ingredients = existing.ingredients;
    if (input.ingredients && input.ingredients.length > 0) {
      // Deletar ingredientes antigos e recriar
      await tx.delete(recipeIngredients).where(eq(recipeIngredients.recipeId, id));

      const ingredientValues = input.ingredients.map((ing) => ({
        id: ing.id ?? crypto.randomUUID(),
        recipeId: id,
        name: ing.name,
        amount: ing.amount,
        unit: ing.unit,
      }));

      ingredients = await tx
        .insert(recipeIngredients)
        .values(ingredientValues)
        .returning();
    }

    return {
      ...updatedRecipe,
      ingredients,
    };
  });
}

export async function deleteRecipe(id: string, userId: string) {
  const [deleted] = await db
    .delete(recipes)
    .where(and(eq(recipes.id, id), eq(recipes.userId, userId)))
    .returning();

  return deleted ?? null;
}
