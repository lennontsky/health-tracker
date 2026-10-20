import { z } from 'zod';

export const ROUTINE_AREAS = [
  'work',
  'sleep',
  'fitness',
  'study',
  'family',
  'meals',
  'leisure',
  'other',
] as const;

export const routineAreaSchema = z.enum(ROUTINE_AREAS);
export type RoutineArea = z.infer<typeof routineAreaSchema>;

export const ROUTINE_AREA_METADATA: Record<
  RoutineArea,
  { label: string; color: string; icon: string; description: string }
> = {
  work: {
    label: 'Trabalho',
    color: '#3B82F6',
    icon: '💼',
    description: 'Jornada profissional, reuniões e projetos',
  },
  sleep: {
    label: 'Sono',
    color: '#6366F1',
    icon: '💤',
    description: 'Descanso noturno, sonecas e higiene do sono',
  },
  fitness: {
    label: 'Saúde e Exercício',
    color: '#10B981',
    icon: '🏃',
    description: 'Academia, esportes, caminhadas e autocuidado físico',
  },
  study: {
    label: 'Estudo',
    color: '#F59E0B',
    icon: '📚',
    description: 'Cursos, leitura, idiomas e aprendizado contínuo',
  },
  family: {
    label: 'Família',
    color: '#EC4899',
    icon: '👨‍👩‍👧',
    description: 'Tempo com filhos, cônjuge, pais e casa',
  },
  meals: {
    label: 'Refeições',
    color: '#F97316',
    icon: '🍽️',
    description: 'Café da manhã, almoço, jantar e culinária',
  },
  leisure: {
    label: 'Lazer e Hobbies',
    color: '#8B5CF6',
    icon: '🎮',
    description: 'Jogos, séries, música, passeios e descanso mental',
  },
  other: {
    label: 'Outros',
    color: '#64748B',
    icon: '⏳',
    description: 'Deslocamentos, burocracias e tarefas gerais',
  },
};

export const routineBlockInputSchema = z
  .object({
    subjectId: z.string().uuid().nullable().optional(),
    title: z.string().min(1, 'Título é obrigatório').max(100, 'Título muito longo'),
    area: routineAreaSchema,
    daysOfWeek: z
      .array(z.number().int().min(0).max(6))
      .min(1, 'Selecione ao menos um dia da semana'),
    startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Formato de hora deve ser HH:mm'),
    endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Formato de hora deve ser HH:mm'),
    color: z.string().max(30).optional().nullable(),
    notes: z.string().max(500).optional().nullable(),
  })
  .refine((data) => data.startTime !== data.endTime, {
    message: 'Horário de início e término não podem ser iguais',
    path: ['endTime'],
  });

export type RoutineBlockInput = z.infer<typeof routineBlockInputSchema>;

export const routineBlockSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  subjectId: z.string().uuid().nullable().optional(),
  title: z.string(),
  area: routineAreaSchema,
  daysOfWeek: z.array(z.number().int().min(0).max(6)),
  startTime: z.string(),
  endTime: z.string(),
  color: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  createdAt: z.string(),
});

export type RoutineBlock = z.infer<typeof routineBlockSchema>;

export const routineAreaSummarySchema = z.object({
  area: routineAreaSchema,
  label: z.string(),
  color: z.string(),
  icon: z.string(),
  totalMinutes: z.number(),
  totalHours: z.number(),
  percentage: z.number(),
});

export type RoutineAreaSummary = z.infer<typeof routineAreaSummarySchema>;

export const routineSummarySchema = z.object({
  totalWeekMinutes: z.number(),
  totalWeekHours: z.number(),
  totalAllocatedMinutes: z.number(),
  totalAllocatedHours: z.number(),
  freeMinutes: z.number(),
  freeHours: z.number(),
  freePercentage: z.number(),
  areas: z.array(routineAreaSummarySchema),
});

export type RoutineSummary = z.infer<typeof routineSummarySchema>;

export const routinePresetIdSchema = z.enum(['standard', 'morning', 'home_office']);
export type RoutinePresetId = z.infer<typeof routinePresetIdSchema>;

export const applyRoutinePresetSchema = z.object({
  presetId: routinePresetIdSchema,
  subjectId: z.string().uuid().nullable().optional(),
  replaceExisting: z.boolean().default(false),
});

export type ApplyRoutinePresetInput = z.infer<typeof applyRoutinePresetSchema>;
