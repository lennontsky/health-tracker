import { z } from 'zod';

export const recipeUnitSchema = z.enum([
  'g',
  'ml',
  'unit',
  'portion',
  'tbsp',
  'tsp',
  'cup',
]);

export type RecipeUnit = z.infer<typeof recipeUnitSchema>;

export const recipeIngredientInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, 'O nome do ingrediente é obrigatório'),
  amount: z.number().min(0.0001, 'A quantidade deve ser maior que zero'),
  unit: recipeUnitSchema,
});

export type RecipeIngredientInput = z.infer<typeof recipeIngredientInputSchema>;

export const recipeIngredientSchema = z.object({
  id: z.string().uuid(),
  recipeId: z.string().uuid(),
  name: z.string(),
  amount: z.number(),
  unit: recipeUnitSchema,
});

export type RecipeIngredient = z.infer<typeof recipeIngredientSchema>;

export const createRecipeSchema = z.object({
  name: z.string().trim().min(1, 'O nome da receita é obrigatório'),
  description: z.string().trim().optional().nullable(),
  instructions: z.string().trim().optional().nullable(),
  servings: z.number().int().min(1, 'O rendimento deve ser no mínimo 1 porção').default(1),
  ingredients: z
    .array(recipeIngredientInputSchema)
    .min(1, 'A receita deve conter pelo menos um ingrediente'),
});

export type CreateRecipeInput = z.infer<typeof createRecipeSchema>;

export const updateRecipeSchema = z.object({
  name: z.string().trim().min(1).optional(),
  description: z.string().trim().optional().nullable(),
  instructions: z.string().trim().optional().nullable(),
  servings: z.number().int().min(1).optional(),
  ingredients: z.array(recipeIngredientInputSchema).min(1).optional(),
});

export type UpdateRecipeInput = z.infer<typeof updateRecipeSchema>;

export const recipeSchema = z.object({
  id: z.string().uuid(),
  userId: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  instructions: z.string().nullable(),
  servings: z.number(),
  createdAt: z.string(),
  ingredients: z.array(recipeIngredientSchema).default([]),
});

export type Recipe = z.infer<typeof recipeSchema>;
