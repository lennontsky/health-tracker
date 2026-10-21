import { z } from 'zod';

export const mealPlanSlotSchema = z.enum([
  'breakfast',
  'lunch',
  'snack',
  'dinner',
]);

export type MealPlanSlot = z.infer<typeof mealPlanSlotSchema>;

export const createMealPlanSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de data inválido (esperado YYYY-MM-DD)'),
  slot: mealPlanSlotSchema,
  title: z.string().trim().min(1, 'O prato ou título é obrigatório'),
  recipeId: z.string().uuid().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
});

export type CreateMealPlanInput = z.infer<typeof createMealPlanSchema>;

export const updateMealPlanSchema = z
  .object({
    title: z.string().trim().min(1, 'O prato ou título é obrigatório').optional(),
    recipeId: z.string().uuid().optional().nullable(),
    notes: z.string().trim().optional().nullable(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Ao menos um campo deve ser fornecido para atualização',
  });

export type UpdateMealPlanInput = z.infer<typeof updateMealPlanSchema>;

export const copyWeekMealPlanSchema = z.object({
  sourceStartDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de data de origem inválido (YYYY-MM-DD)'),
  targetStartDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de data de destino inválido (YYYY-MM-DD)'),
  overwrite: z.boolean().optional().default(false),
});

export type CopyWeekMealPlanInput = z.infer<typeof copyWeekMealPlanSchema>;

export const consumeMealPlanSchema = z.object({
  notes: z.string().trim().optional().nullable(),
  subjectId: z.string().uuid().optional().nullable(),
  eatenAt: z.string().datetime().optional(),
});

export type ConsumeMealPlanInput = z.infer<typeof consumeMealPlanSchema>;

export const mealPlanSchema = z.object({
  id: z.string().uuid(),
  familyId: z.string().nullable().optional(),
  userId: z.string(),
  date: z.string(),
  slot: mealPlanSlotSchema,
  title: z.string(),
  recipeId: z.string().nullable().optional(),
  mealId: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  createdAt: z.string(),
  recipe: z
    .object({
      id: z.string(),
      name: z.string(),
      servings: z.number().optional(),
    })
    .nullable()
    .optional(),
  isConsumed: z.boolean().optional(),
});

export type MealPlan = z.infer<typeof mealPlanSchema>;
