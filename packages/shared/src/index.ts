import { z } from 'zod';
import { recipeUnitSchema } from './schemas/recipe.schema.js';
import type {
  AppointmentPrepSection,
  AppointmentPrepSummary,
} from './schemas/appointment-prep.schema.js';

export * from './schemas/family.schema.js';
export * from './schemas/integration.schema.js';
export * from './schemas/finance.schema.js';
export * from './schemas/backup.schema.js';
export * from './schemas/biometrics.schema.js';
export * from './schemas/recipe.schema.js';
export * from './schemas/health.schema.js';
export * from './schemas/routine.schema.js';
export * from './schemas/habit.schema.js';
export * from './schemas/cycle.schema.js';
export * from './schemas/meal-plan.schema.js';
export * from './schemas/home-preferences.schema.js';
export * from './schemas/plants.schema.js';
export * from './schemas/appointment-prep.schema.js';
export * from './utils/cooking-conversions.js';

export const DEFAULT_USER_ID = '00000000-0000-0000-0000-000000000001';

// Schema de Humor (-5 a +5)
export const moodLogSchema = z.object({
  subjectId: z.string().uuid().optional(),
  score: z.number().min(-5).max(5),
  label: z.string().optional(),
  tags: z.array(z.string()).default([]),
  notes: z.string().optional(),
  loggedAt: z.string().datetime().optional(),
  sendToPsychologist: z.boolean().optional(),
  psychologistNote: z.string().optional(),
});

export type MoodLogInput = z.infer<typeof moodLogSchema>;

// Schema de Medicação
export const medicationSchema = z.object({
  subjectId: z.string().uuid().optional(),
  name: z.string().min(1),
  dosage: z.string().min(1),
  scheduledTime: z.string().optional().default(''),
  dosesPerDay: z.number().int().min(1).default(1),
  isAsNeeded: z.boolean().default(false),
});

export type MedicationInput = z.infer<typeof medicationSchema>;

export const medicationLogSchema = z.object({
  subjectId: z.string().uuid().optional(),
  medicationId: z.string().uuid(),
  takenAt: z.string().datetime().optional(),
  notes: z.string().optional(),
});

export type MedicationLogInput = z.infer<typeof medicationLogSchema>;

export const symptomSchema = z.object({
  subjectId: z.string().uuid().optional(),
  name: z.string().min(1),
});

export type SymptomInput = z.infer<typeof symptomSchema>;

// Schema de Sintomas
export const symptomLogSchema = z.object({
  subjectId: z.string().uuid().optional(),
  symptomName: z.string().min(1),
  intensity: z.number().min(1).max(5),
  notes: z.string().optional(),
  loggedAt: z.string().datetime().optional(),
  medicationLogId: z.string().uuid().optional(),
});

export type SymptomLogInput = z.infer<typeof symptomLogSchema>;

// Schema de Sono
export const sleepLogSchema = z
  .object({
    startTime: z.string().datetime(),
    endTime: z.string().datetime(),
    quality: z.number().int().min(1).max(5),
    notes: z.string().optional(),
  })
  .refine((data) => new Date(data.endTime) > new Date(data.startTime), {
    message: 'endTime must be after startTime',
    path: ['endTime'],
  });

export type SleepLogInput = z.infer<typeof sleepLogSchema>;

// Schema de Refeições
export const mealCategorySchema = z.enum([
  'breakfast',
  'lunch',
  'dinner',
  'snack',
]);

export const mealItemInputSchema = z.object({
  id: z.string().uuid().optional(),
  recipeId: z.string().uuid().optional().nullable(),
  name: z.string().trim().min(1, 'O nome do item é obrigatório'),
  amount: z.number().min(0.0001, 'A quantidade deve ser maior que zero'),
  unit: recipeUnitSchema,
});

export type MealItemInput = z.infer<typeof mealItemInputSchema>;

export const mealItemSchema = z.object({
  id: z.string().uuid(),
  mealId: z.string().uuid(),
  recipeId: z.string().uuid().nullable().optional(),
  name: z.string(),
  amount: z.number(),
  unit: recipeUnitSchema,
});

export type MealItem = z.infer<typeof mealItemSchema>;

export const mealSchema = z.object({
  subjectId: z.string().uuid().optional(),
  category: mealCategorySchema,
  description: z.string().min(1),
  tags: z.array(z.string()).default([]),
  eatenAt: z.string().datetime().optional(),
  items: z.array(mealItemInputSchema).default([]),
});

export type MealInput = z.infer<typeof mealSchema>;

// Schema de Atividades
export const activityCategorySchema = z.enum([
  'social',
  'work',
  'exercise',
  'hobby',
  'other',
]);

export const activityImpactSchema = z.enum([
  'positive',
  'neutral',
  'negative',
]);

export const activityLogSchema = z.object({
  subjectId: z.string().uuid().optional(),
  title: z.string().min(1),
  category: activityCategorySchema,
  impact: activityImpactSchema,
  loggedAt: z.string().datetime().optional(),
  durationMinutes: z.number().int().min(1).optional().nullable(),
  notes: z.string().optional().nullable(),
});

export type ActivityCategory = z.infer<typeof activityCategorySchema>;
export type ActivityImpact = z.infer<typeof activityImpactSchema>;
export type ActivityInput = z.infer<typeof activityLogSchema>;

// Schema de Substâncias
export const substanceLogSchema = z.object({
  subjectId: z.string().uuid().optional(),
  name: z.string().min(1),
  amount: z.number().min(0.01),
  unit: z.string().min(1),
  consumptionMethod: z.string().optional().nullable(),
  effects: z.array(z.string()).default([]),
  loggedAt: z.string().datetime().optional(),
  notes: z.string().optional().nullable(),
});

export type SubstanceInput = z.infer<typeof substanceLogSchema>;
export type SubstanceLog = {
  id: string;
  userId: string;
  name: string;
  amount: number;
  unit: string;
  consumptionMethod: string | null;
  effects: string[];
  loggedAt: string;
  notes: string | null;
  createdAt: string;
};

export const recurrenceFrequencySchema = z.enum(['daily', 'weekly', 'monthly', 'yearly']);
export const recurrenceScopeSchema = z.enum(['this', 'future', 'all']);
export const recurrenceEndTypeSchema = z.enum(['never', 'after', 'until']);

export const recurrenceRuleSchema = z.object({
  frequency: recurrenceFrequencySchema,
  interval: z.number().int().min(1).default(1),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).optional().default([]),
  endType: recurrenceEndTypeSchema.default('never'),
  count: z.number().int().min(1).optional().nullable(),
  until: z.string().optional().nullable(),
  exceptions: z.array(z.string()).optional(),
});

export type RecurrenceFrequency = z.infer<typeof recurrenceFrequencySchema>;
export type RecurrenceScope = z.infer<typeof recurrenceScopeSchema>;
export type RecurrenceEndType = z.infer<typeof recurrenceEndTypeSchema>;
export type RecurrenceRule = z.infer<typeof recurrenceRuleSchema>;

// Schema de Consultas Médicas
export const appointmentStatusSchema = z.enum([
  'scheduled',
  'completed',
  'cancelled',
  'draft',
]);

export const appointmentVisibilitySchema = z.enum(['personal', 'public']);
export type AppointmentVisibility = z.infer<typeof appointmentVisibilitySchema>;

export const attachmentCategorySchema = z.enum([
  'prescription',
  'certificate',
  'exam_request',
  'report',
  'other',
]);

export type AttachmentCategory = z.infer<typeof attachmentCategorySchema>;

export const ATTACHMENT_CATEGORY_LABELS: Record<AttachmentCategory, string> = {
  prescription: 'Receita médica',
  certificate: 'Atestado',
  exam_request: 'Pedido de exame',
  report: 'Laudo / Diagnóstico',
  other: 'Outro',
};

export const COMMON_SPECIALTIES = [
  'Psiquiatria',
  'Psicologia',
  'Clínico Geral',
  'Cardiologia',
  'Dermatologia',
  'Endocrinologia',
  'Ginecologia',
  'Neurologia',
  'Nutrição',
  'Oftalmologia',
  'Ortopedia',
  'Otorrinolaringologia',
  'Urologia',
] as const;

export const baseAppointmentSchema = z.object({
  subjectId: z.string().uuid().optional(),
  tagId: z.string().uuid().optional().nullable(),
  specialty: z.string().min(1),
  professionalName: z.string().min(1),
  appointmentAt: z.string().datetime(),
  endTime: z.string().datetime().optional().nullable(),
  status: appointmentStatusSchema.default('scheduled'),
  visibility: appointmentVisibilitySchema.default('personal'),
  preNotes: z.string().optional(),
  postNotes: z.string().optional(),
  returnDate: z.string().datetime().optional(),
  recurrence: recurrenceRuleSchema.optional().nullable(),
  isRecurring: z.boolean().optional(),
  recurringAppointmentId: z.string().uuid().optional().nullable(),
  scope: recurrenceScopeSchema.optional(),
});

export const appointmentSchema = baseAppointmentSchema.refine(
  (data) => {
    if (!data.endTime) return true;
    return new Date(data.endTime) > new Date(data.appointmentAt);
  },
  {
    message: 'endTime deve ser estritamente posterior a appointmentAt',
    path: ['endTime'],
  },
);

export const updateAppointmentSchema = baseAppointmentSchema.partial().refine(
  (data) => {
    if (!data.endTime || !data.appointmentAt) return true;
    return new Date(data.endTime) > new Date(data.appointmentAt);
  },
  {
    message: 'endTime deve ser estritamente posterior a appointmentAt',
    path: ['endTime'],
  },
);

export type AppointmentInput = z.input<typeof appointmentSchema>;
export type UpdateAppointmentInput = z.infer<typeof updateAppointmentSchema>;
export type AppointmentStatus = z.infer<typeof appointmentStatusSchema>;


export const APPOINTMENT_DURATION_PRESETS_MINUTES = [15, 30, 45, 60, 1440] as const;
export const DEFAULT_APPOINTMENT_DURATION_MINUTES = 60;

export function calculateAppointmentEndTime(
  appointmentAt: string | Date,
  minutes: number = DEFAULT_APPOINTMENT_DURATION_MINUTES,
): string {
  const base = typeof appointmentAt === 'string' ? new Date(appointmentAt) : appointmentAt;
  const end = new Date(base.getTime() + minutes * 60 * 1000);
  return end.toISOString();
}


// ---------------------------------------------------------------------------
// Entidades (formato retornado pela API) — usadas pelo front-end para tipar
// respostas de fetch, sem duplicar as definições do schema Drizzle.
// ---------------------------------------------------------------------------

export type MoodLog = {
  id: string;
  userId: string;
  subjectId?: string;
  score: number;
  label: string | null;
  tags: string[];
  notes: string | null;
  loggedAt: string;
  sentToPsychologist?: boolean;
  humanTrackSyncedAt?: string | null;
  psychologistNote?: string | null;
};

export type Medication = {
  id: string;
  userId: string;
  subjectId?: string;
  name: string;
  dosage: string;
  scheduledTime: string;
  dosesPerDay: number;
  isAsNeeded: boolean;
  createdAt: string;
};

export type MedicationLog = {
  id: string;
  userId: string;
  subjectId?: string;
  medicationId: string;
  takenAt: string;
  notes: string | null;
};

export type MedicationLogWithMedication = {
  id: string;
  userId: string;
  subjectId?: string;
  medicationId: string;
  medicationName: string;
  dosage: string;
  takenAt: string;
  notes: string | null;
};

export type Symptom = {
  id: string;
  userId: string;
  subjectId?: string;
  name: string;
  createdAt: string;
};

export type SymptomLogWithSymptom = {
  id: string;
  userId: string;
  subjectId?: string;
  symptomId: string;
  symptomName: string;
  intensity: number;
  loggedAt: string;
  medicationLogId: string | null;
  notes: string | null;
};

export type SleepLog = {
  id: string;
  userId: string;
  subjectId?: string;
  startTime: string;
  endTime: string;
  quality: number;
  notes: string | null;
};

export type MealCategory = z.infer<typeof mealCategorySchema>;

export type Meal = {
  id: string;
  userId: string;
  subjectId?: string;
  category: MealCategory;
  description: string;
  photoPath: string | null;
  tags: string[];
  eatenAt: string;
  items?: MealItem[];
};

export type Activity = {
  id: string;
  userId: string;
  subjectId?: string;
  title: string;
  category: ActivityCategory;
  impact: ActivityImpact;
  loggedAt: string;
  durationMinutes: number | null;
  notes: string | null;
  createdAt: string;
};

export type DashboardResponse = {
  range: { startDate: string; endDate: string };
  mood: MoodLog[];
  medications: MedicationLogWithMedication[];
  symptoms: SymptomLogWithSymptom[];
  sleep: SleepLog[];
  meals: Meal[];
  activities: Activity[];
  substances: SubstanceLog[];
  upcomingAppointments: Appointment[];
};

export type SubjectType = 'member' | 'child' | 'pet';

export type PendingMedication = {
  id: string;
  name: string;
  dosage: string;
  scheduledTime: string;
  dosesPerDay: number;
  dosesTaken: number;
  isAsNeeded?: boolean;
  subjectId?: string | null;
  subjectName?: string | null;
  subjectType?: SubjectType | null;
};

export type FamilyMemberMedicationItem = {
  id: string;
  name: string;
  dosage: string;
  scheduledTime: string;
  dosesPerDay: number;
  dosesTaken: number;
  isCompleted: boolean;
  isAsNeeded?: boolean;
};

export type FamilyMemberMedicationStatus = {
  subjectId: string;
  subjectName: string;
  subjectType: SubjectType;
  totalDosesExpected: number;
  totalDosesTaken: number;
  allCompleted: boolean;
  medications: FamilyMemberMedicationItem[];
};

export type FamilyMedicationsOverviewResponse = {
  date: string;
  members: FamilyMemberMedicationStatus[];
};

export type DailyTimelineItem = {
  id: string;
  type: 'mood' | 'medication' | 'symptom' | 'sleep' | 'meal' | 'activity' | 'substance';
  timestamp: string;
  title: string;
  description?: string | null;
  badge?: string | null;
  badgeColor?: string;
  isPlanned?: boolean;
};

export type DailySummaryResponse = {
  date: string;
  totalLogs: number;
  pendingMedications: PendingMedication[];
  completedMedications: PendingMedication[];
  asNeededMedications?: PendingMedication[];
  upcomingAppointment: Appointment | null;
  timeline: DailyTimelineItem[];
};

export type AppointmentAttachment = {
  id: string;
  appointmentId: string;
  userId: string;
  fileName: string;
  filePath: string;
  fileType: string;
  fileSize: number;
  category: AttachmentCategory;
  expiresAt: string | null;
  createdAt: string;
};

export type Appointment = {
  id: string;
  userId: string;
  subjectId?: string;
  tagId?: string | null;
  specialty: string;
  professionalName: string;
  appointmentAt: string;
  endTime?: string | null;
  status: AppointmentStatus;
  visibility?: AppointmentVisibility;
  preNotes: string | null;
  postNotes: string | null;
  returnDate: string | null;
  attachments?: AppointmentAttachment[];
  prepSummary?: AppointmentPrepSummary;
  isRecurring?: boolean;
  recurrenceRule?: string | null;
  recurrence?: RecurrenceRule | null;
  recurringAppointmentId?: string | null;
  createdAt: string;
};

export type AppointmentDetail = Appointment & {
  prepSections: AppointmentPrepSection[];
  prepSummary: AppointmentPrepSummary;
};

// ---------------------------------------------------------------------------
// Escala clínica de humor (-5 a +5) — RF01
// ---------------------------------------------------------------------------

export const MOOD_SCALE = [
  { score: 5, label: 'Mania', description: 'Crise de irritabilidade ou agitação', color: '#9333ea' },
  { score: 4, label: 'Eufórica', description: 'Irritabilidade importante', color: '#6366f1' },
  { score: 3, label: 'Hipomania', description: 'Hipomania', color: '#0ea5e9' },
  { score: 2, label: 'Energizada', description: 'Energizada', color: '#16a34a' },
  { score: 1, label: 'Levemente Bem', description: 'Levemente Bem', color: '#22c55e' },
  { score: 0, label: 'Neutro', description: 'Neutro / Estável (Eutímico)', color: '#64748b' },
  { score: -1, label: 'Hipotimia Leve', description: 'Hipotimia Leve', color: '#f59e0b' },
  { score: -2, label: 'Apatia', description: 'Apatia e Anedonia', color: '#ea580c' },
  { score: -3, label: 'Depressão Moderada', description: 'Depressão Moderada', color: '#dc2626' },
  { score: -4, label: 'Paralisada', description: 'Paralisada / Depressão Grave', color: '#b91c1c' },
  { score: -5, label: 'Crise Depressiva', description: 'Crise Depressiva / Mista', color: '#7f1d1d' },
] as const;

export function getMoodScaleEntry(score: number) {
  for (const entry of MOOD_SCALE) {
    if (entry.score === score) {
      return entry;
    }
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Schemas e Tipos: Tags e Calendário (RF08, RF09)
// ---------------------------------------------------------------------------

export const tagSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1, 'Nome da tag é obrigatório'),
  color: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Cor inválida'),
  emoji: z.string().max(32).optional().nullable(),
  isSystem: z.boolean().default(false),
});

export const createTagSchema = tagSchema.omit({ id: true });
export const updateTagSchema = createTagSchema.partial();

export type TagInput = z.infer<typeof createTagSchema>;
export type Tag = {
  id: string;
  userId: string;
  name: string;
  color: string;
  emoji?: string | null;
  isSystem: boolean;
  createdAt: string;
};


export const EXERCISE_CATEGORIES = [
  { id: 'pilates', label: 'Pilates' },
  { id: 'musculacao', label: 'Musculação' },
  { id: 'corrida', label: 'Corrida' },
  { id: 'caminhada', label: 'Caminhada' },
  { id: 'ciclismo', label: 'Ciclismo' },
  { id: 'natacao', label: 'Natação' },
  { id: 'funcional', label: 'Treino Funcional / Cross' },
  { id: 'yoga', label: 'Yoga' },
  { id: 'luta', label: 'Luta / Artes Marciais' },
  { id: 'danca', label: 'Dança' },
  { id: 'esportes', label: 'Esportes Coletivos' },
  { id: 'outro', label: 'Outro' },
] as const;

export type ExerciseCategoryId = typeof EXERCISE_CATEGORIES[number]['id'];
export const DEFAULT_EXERCISE_CATEGORY_ID = 'pilates';

export const eventSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().min(1, 'Título é obrigatório'),
  description: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  isAllDay: z.boolean().default(false),
  tagId: z.string().uuid().optional().nullable(),
  subjectId: z.string().uuid().optional().nullable(),
  recurrence: recurrenceRuleSchema.optional().nullable(),
  recurringEventId: z.string().uuid().optional().nullable(),
  isRecurring: z.boolean().optional(),
  scope: recurrenceScopeSchema.optional(),
  activityCategoryId: z.string().optional().nullable(),
  durationMinutes: z.number().int().min(1).optional().nullable(),
  photoUrl: z.string().optional().nullable(),
  emoji: z.string().max(32).optional().nullable(),
});

export const createEventSchema = eventSchema.omit({ id: true }).refine(
  (data) => data.isAllDay || new Date(data.endTime) >= new Date(data.startTime),
  {
    message: 'endTime must be after or equal to startTime',
    path: ['endTime'],
  }
);

export const updateEventSchema = eventSchema.omit({ id: true }).partial();

export type EventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export type CalendarEvent = {
  id: string;
  userId: string;
  familyId?: string | null;
  createdByUserId?: string | null;
  subjectId?: string | null;
  title: string;
  description: string | null;
  location: string | null;
  startTime: string;
  endTime: string;
  isAllDay: boolean;
  tagId: string | null;
  tag?: Tag | null;
  activityCategoryId?: string | null;
  durationMinutes?: number | null;
  photoUrl?: string | null;
  emoji?: string | null;
  createdAt: string;
  isRecurring?: boolean;
  recurringEventId?: string | null;
  recurrence?: RecurrenceRule | null;
  scope?: RecurrenceScope;
};

export type CalendarEntryType = 'event' | 'appointment' | 'recurring_bill';

export type CalendarBillDetails = {
  billId: string;
  expectedAmount: number;
  paidAmount?: number;
  paidAt?: string;
  paidTransactionId?: string;
  status: 'pending' | 'paid';
  categoryId?: string;
  dueDay: number;
  monthYear: string;
};

export type CalendarFeedItem = {
  id: string;
  type: CalendarEntryType;
  title: string;
  description?: string | null;
  location?: string | null;
  startTime: string;
  endTime: string;
  isAllDay: boolean;
  tagId?: string | null;
  tag?: Tag | null;
  subjectId?: string | null;
  activityCategoryId?: string | null;
  durationMinutes?: number | null;
  photoUrl?: string | null;
  emoji?: string | null;
  status?: AppointmentStatus;
  billDetails?: CalendarBillDetails;
  originalItem?: CalendarEvent | Appointment | any;
  isRecurring?: boolean;
  recurringEventId?: string | null;
  recurrence?: RecurrenceRule | null;
};

// ---------------------------------------------------------------------------
// Schemas e Tipos: Listas Personalizadas (RF10)
// ---------------------------------------------------------------------------

export const DEFAULT_LIST_CATEGORIES = [
  'Compras',
  'Saúde',
  'Viagem',
  'Pessoal',
  'Rotina',
  'Trabalho',
] as const;
export type DefaultListCategory = (typeof DEFAULT_LIST_CATEGORIES)[number];

export const listVisibilitySchema = z.enum(['personal', 'public']);
export type ListVisibility = z.infer<typeof listVisibilitySchema>;

export const createListSchema = z.object({
  title: z.string().min(1, 'Título é obrigatório').max(200),
  category: z.string().max(50, 'Categoria deve ter no máximo 50 caracteres').trim().optional().nullable(),
  subjectId: z.string().uuid().optional().nullable(),
  eventId: z.string().uuid().optional().nullable(),
  visibility: listVisibilitySchema.default('personal'),
  notes: z.string().optional().default(''),
  isFeatured: z.boolean().optional().default(false),
  isArchived: z.boolean().optional().default(false),
});

export const updateListSchema = createListSchema.partial();

export type CreateListInput = z.input<typeof createListSchema>;
export type UpdateListInput = z.infer<typeof updateListSchema>;

export const createListItemSchema = z.object({
  body: z.string().min(1, 'Conteúdo do item é obrigatório').max(500),
  checked: z.boolean().optional().default(false),
  sortOrder: z.number().int().optional(),
});

export const updateListItemSchema = z.object({
  body: z.string().min(1).max(500).optional(),
  checked: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export type CreateListItemInput = z.input<typeof createListItemSchema>;
export type UpdateListItemInput = z.infer<typeof updateListItemSchema>;


export interface ListItemResponse {
  id: string;
  listId: string;
  userId: string;
  body: string;
  checked: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ListEventSummary {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  isAllDay?: boolean;
}

export interface ListResponse {
  id: string;
  userId: string;
  category?: string | null;
  subjectId?: string | null;
  eventId?: string | null;
  event?: ListEventSummary | null;
  title: string;
  visibility: ListVisibility;
  notes: string;
  isFeatured: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  items?: ListItemResponse[];
}

// ---------------------------------------------------------------------------
// Schemas de Reações e Frequência Semanal de Atividades Físicas (Issue #161)
// ---------------------------------------------------------------------------

export const activityReactionEmojiSchema = z.string().min(1).max(8);

export const addActivityReactionSchema = z.object({
  eventId: z.string().uuid(),
  emoji: activityReactionEmojiSchema,
});
export type AddActivityReactionInput = z.infer<typeof addActivityReactionSchema>;

export const removeActivityReactionSchema = z.object({
  eventId: z.string().uuid(),
  emoji: activityReactionEmojiSchema,
});
export type RemoveActivityReactionInput = z.infer<typeof removeActivityReactionSchema>;

export interface ActivityReactionItem {
  id: string;
  eventId: string;
  userId: string;
  userName: string;
  userAvatarUrl?: string | null;
  emoji: string;
  createdAt: string;
}

export type WeeklyDayStatusType = 'completed' | 'scheduled' | 'missed' | 'none';

export interface WeeklyDayStatus {
  date: string; // YYYY-MM-DD
  dayOfWeek: number; // 0=Domingo, 1=Segunda, etc.
  dayLabel: string; // 'D', 'S', 'T', 'Q', 'Q', 'S', 'S'
  status: WeeklyDayStatusType;
  eventId?: string | null;
  eventTitle?: string | null;
}

export interface ActivityWeeklyFrequency {
  weekNumber: number;
  weekLabel: string; // Ex: 'Semana 41'
  startDate: string;
  endDate: string;
  days: WeeklyDayStatus[];
}

export interface PolaroidActivityPost {
  id: string;
  eventId: string;
  userId: string;
  userName: string;
  userAvatarUrl?: string | null;
  subjectId?: string | null;
  subjectName?: string | null;
  subjectAvatarUrl?: string | null;
  title: string;
  description?: string | null;
  location?: string | null;
  activityCategoryId?: string | null;
  activityCategoryLabel?: string | null;
  durationMinutes?: number | null;
  photoUrl?: string | null;
  startTime: string;
  endTime: string;
  isAllDay: boolean;
  isRecurring: boolean;
  recurrence?: RecurrenceRule | null;
  createdAt: string;
  reactions: ActivityReactionItem[];
}




