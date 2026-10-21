import { z } from 'zod';

export const FLOW_INTENSITIES = ['none', 'spotting', 'light', 'medium', 'heavy'] as const;
export const flowIntensitySchema = z.enum(FLOW_INTENSITIES);
export type FlowIntensity = z.infer<typeof flowIntensitySchema>;

export const CRAMPS_SEVERITIES = ['none', 'mild', 'moderate', 'severe'] as const;
export const crampsSeveritySchema = z.enum(CRAMPS_SEVERITIES);
export type CrampsSeverity = z.infer<typeof crampsSeveritySchema>;

export const CYCLE_PHASES = ['menstrual', 'follicular', 'ovulatory', 'luteal', 'unknown'] as const;
export const cyclePhaseSchema = z.enum(CYCLE_PHASES);
export type CyclePhase = z.infer<typeof cyclePhaseSchema>;

export const FLOW_METADATA: Record<
  FlowIntensity,
  { label: string; description: string; color: string; badgeColor: string }
> = {
  none: {
    label: 'Sem Fluxo',
    description: 'Nenhum sangramento menstrual registrado no dia',
    color: '#94a3b8',
    badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  spotting: {
    label: 'Spotting (Escape)',
    description: 'Pequenos escapes ou manchas discretas',
    color: '#f472b6',
    badgeColor: 'bg-pink-100 text-pink-700 dark:bg-pink-950/40 dark:text-pink-300',
  },
  light: {
    label: 'Leve',
    description: 'Fluxo suave de início ou fim de ciclo',
    color: '#fb7185',
    badgeColor: 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300',
  },
  medium: {
    label: 'Moderado',
    description: 'Fluxo médio regular',
    color: '#e11d48',
    badgeColor: 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300',
  },
  heavy: {
    label: 'Intenso',
    description: 'Fluxo abundante com maior volume',
    color: '#9f1239',
    badgeColor: 'bg-red-200 text-red-900 dark:bg-red-900/50 dark:text-red-200',
  },
};

export const CRAMPS_METADATA: Record<
  CrampsSeverity,
  { label: string; icon: string; badgeColor: string }
> = {
  none: {
    label: 'Sem Cólica',
    icon: '😊',
    badgeColor: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
  },
  mild: {
    label: 'Leve',
    icon: '🙂',
    badgeColor: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-950/40 dark:text-yellow-300',
  },
  moderate: {
    label: 'Moderada',
    icon: '😣',
    badgeColor: 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300',
  },
  severe: {
    label: 'Intensa',
    icon: '😫',
    badgeColor: 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300',
  },
};

export const CYCLE_COMMON_SYMPTOMS = [
  { id: 'colica', label: 'Cólica' },
  { id: 'dor_cabeca', label: 'Dor de Cabeça' },
  { id: 'inchaco', label: 'Inchaço / Retenção' },
  { id: 'sensibilidade_seios', label: 'Sensibilidade nos Seios' },
  { id: 'fadiga', label: 'Cansaço / Fadiga' },
  { id: 'acne', label: 'Acne / Oleosidade' },
  { id: 'irritabilidade', label: 'Irritabilidade' },
  { id: 'ansiedade', label: 'Ansiedade' },
  { id: 'desejo_doces', label: 'Desejo de Doces' },
  { id: 'dor_lombar', label: 'Dor Lombar' },
  { id: 'nausea', label: 'Náusea' },
  { id: 'insonia', label: 'Insônia' },
] as const;

export const cycleLogInputSchema = z.object({
  subjectId: z.string().uuid().nullable().optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato AAAA-MM-DD (ex: 2026-10-20)'),
  flow: flowIntensitySchema,
  cramps: crampsSeveritySchema.default('none'),
  mood: z.string().max(50).nullable().optional(),
  symptoms: z.array(z.string()).default([]),
  notes: z.string().max(1000).nullable().optional(),
});

export type CycleLogInput = z.infer<typeof cycleLogInputSchema>;

export const cycleLogSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  subjectId: z.string().uuid().nullable().optional(),
  date: z.string(),
  flow: flowIntensitySchema,
  cramps: crampsSeveritySchema.nullable().optional(),
  mood: z.string().nullable().optional(),
  symptoms: z.array(z.string()),
  notes: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CycleLog = z.infer<typeof cycleLogSchema>;

export const cyclePredictionSchema = z.object({
  hasEnoughData: z.boolean(),
  totalCyclesRecorded: z.number().int().min(0),
  averageCycleLength: z.number().nullable(),
  averagePeriodLength: z.number().nullable(),
  lastPeriodStartDate: z.string().nullable(),
  lastPeriodEndDate: z.string().nullable(),
  nextPeriodStartDate: z.string().nullable(),
  nextPeriodEndDate: z.string().nullable(),
  fertileWindowStartDate: z.string().nullable(),
  fertileWindowEndDate: z.string().nullable(),
  ovulationDate: z.string().nullable(),
  currentPhase: cyclePhaseSchema,
  daysUntilNextPeriod: z.number().nullable(),
  currentDayOfCycle: z.number().nullable(),
});

export type CyclePrediction = z.infer<typeof cyclePredictionSchema>;
