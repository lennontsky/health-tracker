import { z } from 'zod';

const booleanField = z.union([z.boolean(), z.number().transform((val) => Boolean(val))]);
const jsonArrayField = z.union([
  z.array(z.string()),
  z.string().transform((val) => {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }),
]);

export const familyBackupItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  createdAt: z.string(),
});

export const userBackupItemSchema = z.object({
  id: z.string(),
  familyId: z.string().nullable().optional(),
  name: z.string(),
  role: z.enum(['admin', 'member']).or(z.string()),
  createdAt: z.string(),
});

export const dependentBackupItemSchema = z.object({
  id: z.string(),
  familyId: z.string(),
  name: z.string(),
  type: z.enum(['child', 'pet']).or(z.string()),
  createdAt: z.string(),
});

export const tagBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  name: z.string(),
  color: z.string(),
  emoji: z.string().nullable().optional(),
  isSystem: booleanField.default(false),
  createdAt: z.string(),
});

export const eventBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  familyId: z.string().nullable().optional(),
  createdByUserId: z.string().nullable().optional(),
  subjectId: z.string().nullable().optional(),
  tagId: z.string().nullable().optional(),
  title: z.string(),
  description: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  startTime: z.string(),
  endTime: z.string(),
  isAllDay: booleanField.default(false),
  recurrenceRule: z.string().nullable().optional(),
  isRecurring: booleanField.default(false),
  recurringEventId: z.string().nullable().optional(),
  activityCategoryId: z.string().nullable().optional(),
  durationMinutes: z.number().nullable().optional(),
  photoUrl: z.string().nullable().optional(),
  emoji: z.string().nullable().optional(),
  createdAt: z.string(),
});

export const medicationBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  subjectId: z.string().nullable().optional(),
  name: z.string(),
  dosage: z.string(),
  scheduledTime: z.string().optional().default(''),
  dosesPerDay: z.number().default(1),
  isAsNeeded: booleanField.default(false),
  createdAt: z.string(),
});

export const medicationLogBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  familyId: z.string().nullable().optional(),
  createdByUserId: z.string().nullable().optional(),
  subjectId: z.string().nullable().optional(),
  medicationId: z.string(),
  takenAt: z.string(),
  notes: z.string().nullable().optional(),
});

export const symptomBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  subjectId: z.string().nullable().optional(),
  name: z.string(),
  createdAt: z.string(),
});

export const symptomLogBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  familyId: z.string().nullable().optional(),
  createdByUserId: z.string().nullable().optional(),
  subjectId: z.string().nullable().optional(),
  symptomId: z.string(),
  intensity: z.number(),
  loggedAt: z.string(),
  medicationLogId: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
});

export const moodLogBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  familyId: z.string().nullable().optional(),
  createdByUserId: z.string().nullable().optional(),
  subjectId: z.string().nullable().optional(),
  score: z.number(),
  label: z.string().nullable().optional(),
  tags: jsonArrayField.default([]),
  notes: z.string().nullable().optional(),
  loggedAt: z.string(),
});

export const sleepLogBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  familyId: z.string().nullable().optional(),
  createdByUserId: z.string().nullable().optional(),
  subjectId: z.string().nullable().optional(),
  startTime: z.string(),
  endTime: z.string(),
  quality: z.number(),
  notes: z.string().nullable().optional(),
});

export const appointmentBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  familyId: z.string().nullable().optional(),
  createdByUserId: z.string().nullable().optional(),
  subjectId: z.string().nullable().optional(),
  tagId: z.string().nullable().optional(),
  specialty: z.string(),
  professionalName: z.string(),
  appointmentAt: z.string(),
  endTime: z.string().nullable().optional(),
  status: z.enum(['scheduled', 'completed', 'cancelled', 'draft']).or(z.string()).default('scheduled'),
  preNotes: z.string().nullable().optional(),
  postNotes: z.string().nullable().optional(),
  returnDate: z.string().nullable().optional(),
  recurrenceRule: z.string().nullable().optional(),
  isRecurring: z.boolean().nullable().optional(),
  recurringAppointmentId: z.string().nullable().optional(),
  createdAt: z.string(),
});

export const appointmentAttachmentBackupItemSchema = z.object({
  id: z.string(),
  appointmentId: z.string(),
  userId: z.string(),
  fileName: z.string(),
  filePath: z.string(),
  fileType: z.string(),
  fileSize: z.number(),
  category: z.enum(['prescription', 'certificate', 'exam_request', 'report', 'other']).or(z.string()).default('prescription'),
  expiresAt: z.string().nullable().optional(),
  createdAt: z.string(),
});

export const appointmentPrepSectionBackupItemSchema = z.object({
  id: z.string(),
  appointmentId: z.string(),
  userId: z.string(),
  title: z.string(),
  position: z.number().default(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const appointmentPrepItemBackupItemSchema = z.object({
  id: z.string(),
  sectionId: z.string(),
  appointmentId: z.string(),
  userId: z.string(),
  label: z.string(),
  note: z.string().nullable().optional(),
  isChecked: booleanField.default(false),
  position: z.number().default(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const mealBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  familyId: z.string().nullable().optional(),
  createdByUserId: z.string().nullable().optional(),
  subjectId: z.string().nullable().optional(),
  category: z.enum(['breakfast', 'lunch', 'dinner', 'snack']).or(z.string()),
  description: z.string(),
  tags: jsonArrayField.default([]),
  photoPath: z.string().nullable().optional(),
  eatenAt: z.string(),
});

export const activityBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  familyId: z.string().nullable().optional(),
  createdByUserId: z.string().nullable().optional(),
  subjectId: z.string().nullable().optional(),
  title: z.string(),
  category: z.enum(['social', 'work', 'exercise', 'hobby', 'other']).or(z.string()),
  impact: z.enum(['positive', 'neutral', 'negative']).or(z.string()),
  loggedAt: z.string(),
  durationMinutes: z.number().nullable().optional(),
  notes: z.string().nullable().optional(),
  createdAt: z.string(),
});

export const substanceLogBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  familyId: z.string().nullable().optional(),
  createdByUserId: z.string().nullable().optional(),
  subjectId: z.string().nullable().optional(),
  name: z.string(),
  amount: z.number(),
  unit: z.string(),
  consumptionMethod: z.string().nullable().optional(),
  effects: jsonArrayField.default([]),
  loggedAt: z.string(),
  notes: z.string().nullable().optional(),
  createdAt: z.string(),
});

export const listBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  title: z.string(),
  visibility: z.enum(['personal', 'public']).or(z.string()).default('personal'),
  notes: z.string().default(''),
  isFeatured: booleanField.default(false),
  isArchived: booleanField.default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const listItemBackupItemSchema = z.object({
  id: z.string(),
  listId: z.string(),
  userId: z.string(),
  body: z.string(),
  checked: booleanField.default(false),
  sortOrder: z.number().default(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const financeCategoryBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  familyId: z.string().nullable().optional(),
  name: z.string(),
  color: z.string().default('indigo'),
  icon: z.string().default('Tag'),
  type: z.enum(['expense', 'income']).or(z.string()).default('expense'),
  scope: z.enum(['personal', 'business']).or(z.string()).default('personal'),
  isDefault: booleanField.default(false),
  createdAt: z.string(),
});

export const financeTransactionBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  familyId: z.string().nullable().optional(),
  createdByUserId: z.string().nullable().optional(),
  subjectId: z.string().nullable().optional(),
  categoryId: z.string().nullable().optional(),
  type: z.enum(['expense', 'income']).or(z.string()).default('expense'),
  scope: z.enum(['personal', 'business']).or(z.string()).default('personal'),
  linkedTransactionId: z.string().nullable().optional(),
  amount: z.number(),
  description: z.string(),
  paymentMethod: z.enum(['pix', 'credit_card', 'debit_card', 'meal_voucher', 'cash']).or(z.string()),
  authorName: z.string().nullable().optional(),
  recurringBillId: z.string().nullable().optional(),
  debtId: z.string().nullable().optional(),
  transactionDate: z.string(),
  createdAt: z.string(),
});

export const financeRecurringBillBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  familyId: z.string().nullable().optional(),
  categoryId: z.string().nullable().optional(),
  title: z.string(),
  expectedAmount: z.number(),
  dueDay: z.number(),
  isActive: booleanField.default(true),
  createdAt: z.string(),
});

export const financeDebtBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  familyId: z.string().nullable().optional(),
  categoryId: z.string().nullable().optional(),
  title: z.string(),
  creditor: z.string(),
  type: z.enum(['installments', 'free']).or(z.string()).default('installments'),
  installmentAmount: z.number().default(0),
  totalInstallments: z.number().default(1),
  paidInstallments: z.number().default(0),
  totalAmount: z.number().nullable().optional(),
  paidAmount: z.number().default(0),
  startMonthYear: z.string(),
  dueDay: z.number().default(10),
  isActive: booleanField.default(true),
  createdAt: z.string(),
});

export const financeBudgetBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  familyId: z.string().nullable().optional(),
  monthYear: z.string(),
  totalIncomeTarget: z.number(),
  categoryCaps: z.string(),
  createdAt: z.string(),
});

export const biometricLogBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  familyId: z.string().nullable().optional(),
  createdByUserId: z.string().nullable().optional(),
  subjectId: z.string().nullable().optional(),
  weight: z.number().nullable().optional(),
  height: z.number().nullable().optional(),
  loggedAt: z.string(),
  notes: z.string().nullable().optional(),
  createdAt: z.string(),
});

export const routineBlockBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  subjectId: z.string().nullable().optional(),
  title: z.string(),
  area: z.string(),
  daysOfWeek: z.union([
    z.array(z.number()),
    z.string().transform((val) => {
      try {
        const parsed = JSON.parse(val);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }),
  ]),
  startTime: z.string(),
  endTime: z.string(),
  color: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  createdAt: z.string(),
});

export const habitBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  subjectId: z.string().nullable().optional(),
  name: z.string(),
  description: z.string().nullable().optional(),
  frequency: z.string().default('daily'),
  targetDaysPerWeek: z.number().nullable().optional(),
  customDays: z.string().nullable().optional(),
  targetCount: z.number().default(1),
  unit: z.string().nullable().optional(),
  ritual: z.string().default('anytime'),
  icon: z.string().nullable().optional(),
  color: z.string().nullable().optional(),
  isArchived: booleanField.default(false),
  createdAt: z.string(),
});

export const habitLogBackupItemSchema = z.object({
  id: z.string(),
  habitId: z.string(),
  userId: z.string(),
  subjectId: z.string().nullable().optional(),
  completedDate: z.string(),
  count: z.number().default(1),
  notes: z.string().nullable().optional(),
  createdAt: z.string(),
});

export const mealPlanBackupItemSchema = z.object({
  id: z.string(),
  familyId: z.string().nullable().optional(),
  userId: z.string(),
  date: z.string(),
  slot: z.string(),
  title: z.string(),
  recipeId: z.string().nullable().optional(),
  mealId: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  createdAt: z.string(),
});

export const plantBackupItemSchema = z.object({
  id: z.string(),
  userId: z.string(),
  familyId: z.string().nullable().optional(),
  createdByUserId: z.string().nullable().optional(),
  name: z.string(),
  species: z.string().nullable().optional(),
  environment: z.enum(['indoor', 'outdoor']).or(z.string()).default('indoor'),
  startedAt: z.string(),
  coverPhotoUrl: z.string().nullable().optional(),
  phase: z
    .enum(['germination', 'seedling', 'vegetative', 'flowering', 'harvested', 'archived'])
    .or(z.string())
    .default('germination'),
  phaseStartedAt: z.string(),
  photoperiod: z
    .enum(['18/6', '12/12', '20/4', '24/0', 'natural', 'custom'])
    .or(z.string())
    .default('18/6'),
  customPhotoperiod: z.string().nullable().optional(),
  ledOnTime: z.string().nullable().optional(),
  ledOffTime: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const plantLogBackupItemSchema = z.object({
  id: z.string(),
  plantId: z.string(),
  userId: z.string(),
  familyId: z.string().nullable().optional(),
  createdByUserId: z.string().nullable().optional(),
  eventType: z
    .enum(['watering', 'nutrient', 'led_on', 'led_off', 'pruning', 'photo_update'])
    .or(z.string()),
  plantPhase: z
    .enum(['germination', 'seedling', 'vegetative', 'flowering', 'harvested', 'archived'])
    .or(z.string())
    .default('germination'),
  loggedAt: z.string(),
  waterVolumeMl: z.number().nullable().optional(),
  nutrientName: z.string().nullable().optional(),
  nutrientDosage: z.string().nullable().optional(),
  pruningAction: z.string().nullable().optional(),
  heightCm: z.number().nullable().optional(),
  photoUrl: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  createdAt: z.string(),
});

export const backupTablesDataSchema = z.object({
  families: z.array(familyBackupItemSchema).default([]),
  users: z.array(userBackupItemSchema).default([]),
  dependents: z.array(dependentBackupItemSchema).default([]),
  tags: z.array(tagBackupItemSchema).default([]),
  financeCategories: z.array(financeCategoryBackupItemSchema).default([]),
  financeBudgets: z.array(financeBudgetBackupItemSchema).default([]),
  financeRecurringBills: z.array(financeRecurringBillBackupItemSchema).default([]),
  financeDebts: z.array(financeDebtBackupItemSchema).default([]),
  financeTransactions: z.array(financeTransactionBackupItemSchema).default([]),
  events: z.array(eventBackupItemSchema).default([]),
  medications: z.array(medicationBackupItemSchema).default([]),
  medicationLogs: z.array(medicationLogBackupItemSchema).default([]),
  symptoms: z.array(symptomBackupItemSchema).default([]),
  symptomLogs: z.array(symptomLogBackupItemSchema).default([]),
  moodLogs: z.array(moodLogBackupItemSchema).default([]),
  sleepLogs: z.array(sleepLogBackupItemSchema).default([]),
  appointments: z.array(appointmentBackupItemSchema).default([]),
  appointmentAttachments: z.array(appointmentAttachmentBackupItemSchema).default([]),
  appointmentPrepSections: z.array(appointmentPrepSectionBackupItemSchema).default([]),
  appointmentPrepItems: z.array(appointmentPrepItemBackupItemSchema).default([]),
  meals: z.array(mealBackupItemSchema).default([]),
  activities: z.array(activityBackupItemSchema).default([]),
  substanceLogs: z.array(substanceLogBackupItemSchema).default([]),
  biometricLogs: z.array(biometricLogBackupItemSchema).default([]),
  lists: z.array(listBackupItemSchema).default([]),
  listItems: z.array(listItemBackupItemSchema).default([]),
  routineBlocks: z.array(routineBlockBackupItemSchema).default([]),
  habits: z.array(habitBackupItemSchema).default([]),
  habitLogs: z.array(habitLogBackupItemSchema).default([]),
  mealPlans: z.array(mealPlanBackupItemSchema).default([]),
  plants: z.array(plantBackupItemSchema).default([]),
  plantLogs: z.array(plantLogBackupItemSchema).default([]),
});

export const backupDataSchema = z.object({
  version: z.number().int().default(1),
  exportedAt: z.string(),
  data: backupTablesDataSchema,
});

export const restoreModeSchema = z.enum(['replace', 'merge']);

export const restoreBackupInputSchema = z.object({
  mode: restoreModeSchema.default('replace'),
  backup: backupDataSchema,
});

export type BackupTablesData = z.infer<typeof backupTablesDataSchema>;
export type BackupData = z.infer<typeof backupDataSchema>;
export type RestoreMode = z.infer<typeof restoreModeSchema>;
export type RestoreBackupInput = z.infer<typeof restoreBackupInputSchema>;
