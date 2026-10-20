import { z } from 'zod';

export const HABIT_FREQUENCIES = ['daily', 'weekly', 'custom_days'] as const;
export const habitFrequencySchema = z.enum(HABIT_FREQUENCIES);
export type HabitFrequency = z.infer<typeof habitFrequencySchema>;

export const HABIT_RITUALS = ['morning', 'evening', 'anytime', 'custom'] as const;
export const habitRitualSchema = z.enum(HABIT_RITUALS);
export type HabitRitual = z.infer<typeof habitRitualSchema>;

export const HABIT_RITUAL_METADATA: Record<
  HabitRitual,
  { label: string; icon: string; description: string }
> = {
  morning: {
    label: 'Ritual Matinal',
    icon: '☀️',
    description: 'Hábitos para começar bem o dia',
  },
  evening: {
    label: 'Ritual Noturno',
    icon: '🌙',
    description: 'Hábitos para desacelerar e encerrar o dia',
  },
  anytime: {
    label: 'Qualquer Horário',
    icon: '⚡',
    description: 'Hábitos flexíveis ao longo do dia',
  },
  custom: {
    label: 'Personalizado',
    icon: '🎯',
    description: 'Hábitos em horários ou rituais específicos',
  },
};

export const habitInputSchema = z.object({
  subjectId: z.string().uuid().nullable().optional(),
  name: z.string().min(1, 'Nome do hábito é obrigatório').max(100, 'Nome muito longo'),
  description: z.string().max(500).optional().nullable(),
  frequency: habitFrequencySchema.default('daily'),
  targetDaysPerWeek: z.number().int().min(1).max(7).optional().nullable(),
  customDays: z.array(z.number().int().min(0).max(6)).optional().nullable(),
  targetCount: z.number().int().min(1).default(1),
  unit: z.string().max(30).optional().nullable(),
  ritual: habitRitualSchema.default('anytime'),
  icon: z.string().max(20).optional().nullable(),
  color: z.string().max(30).optional().nullable(),
  isArchived: z.boolean().default(false),
});

export type HabitInput = z.infer<typeof habitInputSchema>;

export const habitSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  subjectId: z.string().uuid().nullable().optional(),
  name: z.string(),
  description: z.string().nullable().optional(),
  frequency: habitFrequencySchema,
  targetDaysPerWeek: z.number().nullable().optional(),
  customDays: z.array(z.number()).nullable().optional(),
  targetCount: z.number(),
  unit: z.string().nullable().optional(),
  ritual: habitRitualSchema,
  icon: z.string().nullable().optional(),
  color: z.string().nullable().optional(),
  isArchived: z.boolean(),
  createdAt: z.string(),
});

export type Habit = z.infer<typeof habitSchema>;

export const habitLogInputSchema = z.object({
  habitId: z.string().uuid(),
  completedDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato YYYY-MM-DD'),
  count: z.number().int().min(1).default(1),
  notes: z.string().max(500).optional().nullable(),
  subjectId: z.string().uuid().nullable().optional(),
});

export type HabitLogInput = z.infer<typeof habitLogInputSchema>;

export const habitLogSchema = z.object({
  id: z.string().uuid(),
  habitId: z.string().uuid(),
  userId: z.string().uuid(),
  subjectId: z.string().uuid().nullable().optional(),
  completedDate: z.string(),
  count: z.number(),
  notes: z.string().nullable().optional(),
  createdAt: z.string(),
});

export type HabitLog = z.infer<typeof habitLogSchema>;

export const habitWithProgressSchema = habitSchema.extend({
  isCompletedToday: z.boolean(),
  todayCount: z.number(),
  currentStreak: z.number(),
  bestStreak: z.number(),
  completedDates: z.array(z.string()),
  weeklyCompletionRate: z.number(),
});

export type HabitWithProgress = z.infer<typeof habitWithProgressSchema>;

export const habitsTodaySummarySchema = z.object({
  totalHabits: z.number(),
  completedCount: z.number(),
  pendingCount: z.number(),
  completionPercentage: z.number(),
  habits: z.array(habitWithProgressSchema),
});

export type HabitsTodaySummary = z.infer<typeof habitsTodaySummarySchema>;
