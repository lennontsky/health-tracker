import {
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  uuid,
} from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';
import type { HomeWidgetConfig } from '@health-tracker/shared';

// ----------------------------------------------------------------------
// TABELAS NATIVAS POSTGRESQL (35 TABELAS)
// ----------------------------------------------------------------------

export const families = pgTable('families', {
  id: uuid('id').primaryKey(),
  name: text('name').notNull(),
  createdAt: text('created_at').notNull(),
});

export const users = pgTable('users', {
  id: uuid('id').primaryKey(),
  familyId: uuid('family_id').references(() => families.id),
  name: text('name').notNull(),
  role: text('role', { enum: ['admin', 'member'] }).default('member').notNull(),
  avatarUrl: text('avatar_url'),
  createdAt: text('created_at').notNull(),
});

export const dependents = pgTable('dependents', {
  id: uuid('id').primaryKey(),
  familyId: uuid('family_id').notNull().references(() => families.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  type: text('type', { enum: ['child', 'pet'] }).notNull(),
  avatarUrl: text('avatar_url'),
  createdAt: text('created_at').notNull(),
});

export const tags = pgTable(
  'tags',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    color: text('color').notNull(),
    emoji: text('emoji'),
    isSystem: boolean('is_system').notNull().default(false),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('tags_user_id_idx').on(table.userId),
    userNameIdx: index('tags_user_name_idx').on(table.userId, table.name),
  }),
);

export const events = pgTable(
  'events',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id').references(() => families.id),
    createdByUserId: uuid('created_by_user_id').references(() => users.id),
    subjectId: uuid('subject_id'),
    tagId: uuid('tag_id').references(() => tags.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    description: text('description'),
    location: text('location'),
    startTime: text('start_time').notNull(),
    endTime: text('end_time').notNull(),
    isAllDay: boolean('is_all_day').notNull().default(false),
    recurrenceRule: text('recurrence_rule'),
    isRecurring: boolean('is_recurring').notNull().default(false),
    recurringEventId: uuid('recurring_event_id'),
    activityCategoryId: text('activity_category_id'),
    durationMinutes: integer('duration_minutes'),
    photoUrl: text('photo_url'),
    emoji: text('emoji'),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    userStartTimeIdx: index('events_user_start_time_idx').on(table.userId, table.startTime),
    userEndTimeIdx: index('events_user_end_time_idx').on(table.userId, table.endTime),
    subjectIdIdx: index('events_subject_id_idx').on(table.subjectId),
    tagIdIdx: index('events_tag_id_idx').on(table.tagId),
    recurringEventIdIdx: index('events_recurring_event_id_idx').on(table.recurringEventId),
  }),
);

export const eventReactions = pgTable(
  'event_reactions',
  {
    id: uuid('id').primaryKey(),
    eventId: uuid('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    emoji: text('emoji').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    eventIdIdx: index('event_reactions_event_id_idx').on(table.eventId),
    userIdIdx: index('event_reactions_user_id_idx').on(table.userId),
    uniqueReaction: index('event_reactions_unique_idx').on(table.eventId, table.userId, table.emoji),
  }),
);

export const medications = pgTable(
  'medications',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    subjectId: uuid('subject_id'),
    name: text('name').notNull(),
    dosage: text('dosage').notNull(),
    scheduledTime: text('scheduled_time').notNull().default(''),
    dosesPerDay: integer('doses_per_day').notNull().default(1),
    isAsNeeded: boolean('is_as_needed').notNull().default(false),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('medications_user_id_idx').on(table.userId),
  }),
);

export const medicationLogs = pgTable(
  'medication_logs',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id').references(() => families.id),
    createdByUserId: uuid('created_by_user_id').references(() => users.id),
    subjectId: uuid('subject_id'),
    medicationId: uuid('medication_id').notNull().references(() => medications.id, { onDelete: 'cascade' }),
    takenAt: text('taken_at').notNull(),
    notes: text('notes'),
  },
  (table) => ({
    userTakenAtIdx: index('medication_logs_user_taken_at_idx').on(table.userId, table.takenAt),
    medicationIdIdx: index('medication_logs_medication_id_idx').on(table.medicationId),
    subjectIdIdx: index('medication_logs_subject_id_idx').on(table.subjectId),
  }),
);

export const symptoms = pgTable(
  'symptoms',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    subjectId: uuid('subject_id'),
    name: text('name').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('symptoms_user_id_idx').on(table.userId),
    userNameIdx: index('symptoms_user_name_idx').on(table.userId, table.name),
  }),
);

export const symptomLogs = pgTable(
  'symptom_logs',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id').references(() => families.id),
    createdByUserId: uuid('created_by_user_id').references(() => users.id),
    subjectId: uuid('subject_id'),
    symptomId: uuid('symptom_id').notNull().references(() => symptoms.id, { onDelete: 'cascade' }),
    intensity: integer('intensity').notNull(),
    loggedAt: text('logged_at').notNull(),
    medicationLogId: uuid('medication_log_id').references(() => medicationLogs.id, { onDelete: 'set null' }),
    notes: text('notes'),
  },
  (table) => ({
    intensityRange: check('symptom_logs_intensity_range', sql`${table.intensity} BETWEEN 1 AND 5`),
    userLoggedAtIdx: index('symptom_logs_user_logged_at_idx').on(table.userId, table.loggedAt),
    symptomIdIdx: index('symptom_logs_symptom_id_idx').on(table.symptomId),
    subjectIdIdx: index('symptom_logs_subject_id_idx').on(table.subjectId),
  }),
);

export const moodLogs = pgTable(
  'mood_logs',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id').references(() => families.id),
    createdByUserId: uuid('created_by_user_id').references(() => users.id),
    subjectId: uuid('subject_id'),
    score: integer('score').notNull(),
    label: text('label'),
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    notes: text('notes'),
    loggedAt: text('logged_at').notNull(),
    sentToPsychologist: boolean('sent_to_psychologist').notNull().default(false),
    humanTrackSyncedAt: text('humantrack_synced_at'),
    psychologistNote: text('psychologist_note'),
  },
  (table) => ({
    scoreRange: check('mood_logs_score_range', sql`${table.score} BETWEEN -5 AND 5`),
    userLoggedAtIdx: index('mood_logs_user_logged_at_idx').on(table.userId, table.loggedAt),
    subjectIdIdx: index('mood_logs_subject_id_idx').on(table.subjectId),
  }),
);

export const sleepLogs = pgTable(
  'sleep_logs',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id').references(() => families.id),
    createdByUserId: uuid('created_by_user_id').references(() => users.id),
    subjectId: uuid('subject_id'),
    startTime: text('start_time').notNull(),
    endTime: text('end_time').notNull(),
    quality: integer('quality').notNull(),
    notes: text('notes'),
  },
  (table) => ({
    qualityRange: check('sleep_logs_quality_range', sql`${table.quality} BETWEEN 1 AND 5`),
    timeOrder: check('sleep_logs_time_order', sql`${table.endTime} > ${table.startTime}`),
    userStartTimeIdx: index('sleep_logs_user_start_time_idx').on(table.userId, table.startTime),
    subjectIdIdx: index('sleep_logs_subject_id_idx').on(table.subjectId),
  }),
);

export const appointments = pgTable(
  'appointments',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id').references(() => families.id),
    createdByUserId: uuid('created_by_user_id').references(() => users.id),
    subjectId: uuid('subject_id'),
    tagId: uuid('tag_id').references(() => tags.id, { onDelete: 'set null' }),
    specialty: text('specialty').notNull(),
    professionalName: text('professional_name').notNull(),
    appointmentAt: text('appointment_at').notNull(),
    endTime: text('end_time'),
    status: text('status', { enum: ['scheduled', 'completed', 'cancelled', 'draft'] }).notNull().default('scheduled'),
    visibility: text('visibility', { enum: ['personal', 'public'] }).notNull().default('personal'),
    preNotes: text('pre_notes'),
    postNotes: text('post_notes'),
    returnDate: text('return_date'),
    recurrenceRule: text('recurrence_rule'),
    isRecurring: boolean('is_recurring').notNull().default(false),
    recurringAppointmentId: uuid('recurring_appointment_id'),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    statusValid: check('appointments_status_valid', sql`${table.status} IN ('scheduled', 'completed', 'cancelled', 'draft')`),
    visibilityValid: check('appointments_visibility_valid', sql`${table.visibility} IN ('personal', 'public')`),
    userAppointmentAtIdx: index('appointments_user_appointment_at_idx').on(table.userId, table.appointmentAt),
    subjectIdIdx: index('appointments_subject_id_idx').on(table.subjectId),
    tagIdIdx: index('appointments_tag_id_idx').on(table.tagId),
    recurringAppointmentIdIdx: index('appointments_recurring_appointment_id_idx').on(table.recurringAppointmentId),
  }),
);

export const appointmentAttachments = pgTable(
  'appointment_attachments',
  {
    id: uuid('id').primaryKey(),
    appointmentId: uuid('appointment_id').notNull().references(() => appointments.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    fileName: text('file_name').notNull(),
    filePath: text('file_path').notNull(),
    fileType: text('file_type').notNull(),
    fileSize: integer('file_size').notNull(),
    category: text('category', { enum: ['prescription', 'certificate', 'exam_request', 'report', 'other'] }).notNull().default('prescription'),
    expiresAt: text('expires_at'),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    appointmentIdIdx: index('appointment_attachments_appointment_id_idx').on(table.appointmentId),
    userIdIdx: index('appointment_attachments_user_id_idx').on(table.userId),
  }),
);

export const appointmentPrepSections = pgTable(
  'appointment_prep_sections',
  {
    id: uuid('id').primaryKey(),
    appointmentId: uuid('appointment_id').notNull().references(() => appointments.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    position: integer('position').notNull().default(0),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => ({
    appointmentIdIdx: index('appointment_prep_sections_appointment_id_idx').on(table.appointmentId),
    userIdIdx: index('appointment_prep_sections_user_id_idx').on(table.userId),
  }),
);

export const appointmentPrepItems = pgTable(
  'appointment_prep_items',
  {
    id: uuid('id').primaryKey(),
    sectionId: uuid('section_id').notNull().references(() => appointmentPrepSections.id, { onDelete: 'cascade' }),
    appointmentId: uuid('appointment_id').notNull().references(() => appointments.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    note: text('note'),
    isChecked: boolean('is_checked').notNull().default(false),
    position: integer('position').notNull().default(0),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => ({
    sectionIdIdx: index('appointment_prep_items_section_id_idx').on(table.sectionId),
    appointmentIdIdx: index('appointment_prep_items_appointment_id_idx').on(table.appointmentId),
    userIdIdx: index('appointment_prep_items_user_id_idx').on(table.userId),
  }),
);

export const meals = pgTable(
  'meals',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id').references(() => families.id),
    createdByUserId: uuid('created_by_user_id').references(() => users.id),
    subjectId: uuid('subject_id'),
    category: text('category', { enum: ['breakfast', 'lunch', 'dinner', 'snack'] }).notNull(),
    description: text('description').notNull(),
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    photoPath: text('photo_path'),
    eatenAt: text('eaten_at').notNull(),
  },
  (table) => ({
    categoryValid: check('meals_category_valid', sql`${table.category} IN ('breakfast', 'lunch', 'dinner', 'snack')`),
    userEatenAtIdx: index('meals_user_eaten_at_idx').on(table.userId, table.eatenAt),
    subjectIdIdx: index('meals_subject_id_idx').on(table.subjectId),
  }),
);

export const recipes = pgTable(
  'recipes',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description'),
    instructions: text('instructions'),
    servings: doublePrecision('servings').notNull().default(1),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('recipes_user_id_idx').on(table.userId),
  }),
);

export const recipeIngredients = pgTable(
  'recipe_ingredients',
  {
    id: uuid('id').primaryKey(),
    recipeId: uuid('recipe_id').notNull().references(() => recipes.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    amount: doublePrecision('amount').notNull(),
    unit: text('unit', { enum: ['g', 'ml', 'unit', 'portion', 'tbsp', 'tsp', 'cup'] }).notNull(),
  },
  (table) => ({
    recipeIdIdx: index('recipe_ingredients_recipe_id_idx').on(table.recipeId),
  }),
);

export const mealItems = pgTable(
  'meal_items',
  {
    id: uuid('id').primaryKey(),
    mealId: uuid('meal_id').notNull().references(() => meals.id, { onDelete: 'cascade' }),
    recipeId: uuid('recipe_id').references(() => recipes.id, { onDelete: 'set null' }),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    amount: doublePrecision('amount').notNull(),
    unit: text('unit', { enum: ['g', 'ml', 'unit', 'portion', 'tbsp', 'tsp', 'cup'] }).notNull(),
  },
  (table) => ({
    mealIdIdx: index('meal_items_meal_id_idx').on(table.mealId),
    recipeIdIdx: index('meal_items_recipe_id_idx').on(table.recipeId),
    userIdIdx: index('meal_items_user_id_idx').on(table.userId),
  }),
);

export const activities = pgTable(
  'activities',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id').references(() => families.id),
    createdByUserId: uuid('created_by_user_id').references(() => users.id),
    subjectId: uuid('subject_id'),
    title: text('title').notNull(),
    category: text('category', { enum: ['social', 'work', 'exercise', 'hobby', 'other'] }).notNull(),
    impact: text('impact', { enum: ['positive', 'neutral', 'negative'] }).notNull(),
    loggedAt: text('logged_at').notNull(),
    durationMinutes: integer('duration_minutes'),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    categoryValid: check('activities_category_valid', sql`${table.category} IN ('social', 'work', 'exercise', 'hobby', 'other')`),
    impactValid: check('activities_impact_valid', sql`${table.impact} IN ('positive', 'neutral', 'negative')`),
    userLoggedAtIdx: index('activities_user_logged_at_idx').on(table.userId, table.loggedAt),
    subjectIdIdx: index('activities_subject_id_idx').on(table.subjectId),
  }),
);

export const substanceLogs = pgTable(
  'substance_logs',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id').references(() => families.id),
    createdByUserId: uuid('created_by_user_id').references(() => users.id),
    subjectId: uuid('subject_id'),
    name: text('name').notNull(),
    amount: integer('amount').notNull(),
    unit: text('unit').notNull(),
    consumptionMethod: text('consumption_method'),
    effects: jsonb('effects').$type<string[]>().notNull().default([]),
    loggedAt: text('logged_at').notNull(),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    userLoggedAtIdx: index('substance_logs_user_logged_at_idx').on(table.userId, table.loggedAt),
    subjectIdIdx: index('substance_logs_subject_id_idx').on(table.subjectId),
  }),
);

export const biometricLogs = pgTable(
  'biometric_logs',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id').references(() => families.id),
    createdByUserId: uuid('created_by_user_id').references(() => users.id),
    subjectId: uuid('subject_id'),
    weight: doublePrecision('weight'),
    height: doublePrecision('height'),
    loggedAt: text('logged_at').notNull(),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    userLoggedAtIdx: index('biometric_logs_user_logged_at_idx').on(table.userId, table.loggedAt),
    subjectIdIdx: index('biometric_logs_subject_id_idx').on(table.subjectId),
  }),
);

export const lists = pgTable(
  'lists',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    subjectId: uuid('subject_id'),
    eventId: uuid('event_id').references(() => events.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    category: text('category'),
    visibility: text('visibility', { enum: ['personal', 'public'] }).notNull().default('personal'),
    notes: text('notes').notNull().default(''),
    isFeatured: boolean('is_featured').notNull().default(false),
    isArchived: boolean('is_archived').notNull().default(false),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('lists_user_id_idx').on(table.userId),
    subjectIdIdx: index('lists_subject_id_idx').on(table.subjectId),
    eventIdIdx: index('lists_event_id_idx').on(table.eventId),
    userArchivedIdx: index('lists_user_is_archived_idx').on(table.userId, table.isArchived),
  }),
);

export const listItems = pgTable(
  'list_items',
  {
    id: uuid('id').primaryKey(),
    listId: uuid('list_id').notNull().references(() => lists.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    body: text('body').notNull(),
    checked: boolean('checked').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => ({
    listIdIdx: index('list_items_list_id_idx').on(table.listId),
    userIdIdx: index('list_items_user_id_idx').on(table.userId),
  }),
);

export const integrations = pgTable(
  'integrations',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    provider: text('provider').notNull(),
    enabled: boolean('enabled').notNull().default(false),
    config: jsonb('config').$type<Record<string, any>>().notNull().default({}),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => ({
    userIdProviderIdx: index('integrations_user_id_provider_idx').on(table.userId, table.provider),
  }),
);

export const financeCategories = pgTable('finance_categories', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  familyId: uuid('family_id').references(() => families.id),
  name: text('name').notNull(),
  color: text('color').notNull().default('indigo'),
  icon: text('icon').notNull().default('Tag'),
  type: text('type', { enum: ['expense', 'income'] }).notNull().default('expense'),
  scope: text('scope', { enum: ['personal', 'business'] }).notNull().default('personal'),
  isDefault: boolean('is_default').notNull().default(false),
  createdAt: text('created_at').notNull(),
});

export const financeTransactions = pgTable('finance_transactions', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  familyId: uuid('family_id').references(() => families.id),
  createdByUserId: uuid('created_by_user_id').references(() => users.id),
  subjectId: uuid('subject_id'),
  categoryId: uuid('category_id').references(() => financeCategories.id),
  type: text('type', { enum: ['expense', 'income'] }).notNull().default('expense'),
  scope: text('scope', { enum: ['personal', 'business'] }).notNull().default('personal'),
  linkedTransactionId: uuid('linked_transaction_id'),
  amount: integer('amount').notNull(), // Em centavos
  description: text('description').notNull(),
  paymentMethod: text('payment_method', { enum: ['pix', 'credit_card', 'debit_card', 'meal_voucher', 'cash'] }).notNull(),
  authorName: text('author_name'),
  recurringBillId: uuid('recurring_bill_id'),
  debtId: uuid('debt_id'),
  transactionDate: text('transaction_date').notNull(),
  createdAt: text('created_at').notNull(),
});

export const financeRecurringBills = pgTable('finance_recurring_bills', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  familyId: uuid('family_id').references(() => families.id),
  categoryId: uuid('category_id').references(() => financeCategories.id),
  title: text('title').notNull(),
  expectedAmount: integer('expected_amount').notNull(), // Em centavos
  dueDay: integer('due_day').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: text('created_at').notNull(),
});

export const financeRecurringBillSkips = pgTable(
  'finance_recurring_bill_skips',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    recurringBillId: uuid('recurring_bill_id')
      .notNull()
      .references(() => financeRecurringBills.id, { onDelete: 'cascade' }),
    monthYear: text('month_year').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('finance_recurring_bill_skips_user_id_idx').on(table.userId),
    billMonthIdx: index('finance_recurring_bill_skips_bill_month_idx').on(
      table.recurringBillId,
      table.monthYear,
    ),
  }),
);

export const financeDebts = pgTable('finance_debts', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  familyId: uuid('family_id').references(() => families.id),
  categoryId: uuid('category_id').references(() => financeCategories.id),
  title: text('title').notNull(),
  creditor: text('creditor').notNull(),
  type: text('type').notNull().default('installments'),
  installmentAmount: integer('installment_amount').notNull(), // Em centavos
  totalInstallments: integer('total_installments').notNull(),
  paidInstallments: integer('paid_installments').notNull().default(0),
  totalAmount: integer('total_amount'), // Em centavos
  paidAmount: integer('paid_amount').notNull().default(0), // Em centavos
  startMonthYear: text('start_month_year').notNull(),
  dueDay: integer('due_day').notNull().default(10),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: text('created_at').notNull(),
});

export const financeBudgets = pgTable('finance_budgets', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  familyId: uuid('family_id').references(() => families.id),
  monthYear: text('month_year').notNull(),
  totalIncomeTarget: integer('total_income_target').notNull(), // Em centavos
  categoryCaps: text('category_caps').notNull(), // JSON serializado como texto
  createdAt: text('created_at').notNull(),
});

export const routineBlocks = pgTable(
  'routine_blocks',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    subjectId: uuid('subject_id'),
    title: text('title').notNull(),
    area: text('area').notNull(),
    daysOfWeek: text('days_of_week').notNull(),
    startTime: text('start_time').notNull(),
    endTime: text('end_time').notNull(),
    color: text('color'),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('routine_blocks_user_id_idx').on(table.userId),
    subjectIdIdx: index('routine_blocks_subject_id_idx').on(table.subjectId),
  }),
);

export const habits = pgTable(
  'habits',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    subjectId: uuid('subject_id'),
    name: text('name').notNull(),
    description: text('description'),
    frequency: text('frequency').notNull().default('daily'),
    targetDaysPerWeek: integer('target_days_per_week'),
    customDays: text('custom_days'),
    targetCount: integer('target_count').notNull().default(1),
    unit: text('unit'),
    ritual: text('ritual').notNull().default('anytime'),
    icon: text('icon'),
    color: text('color'),
    isArchived: boolean('is_archived').notNull().default(false),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('habits_user_id_idx').on(table.userId),
    subjectIdIdx: index('habits_subject_id_idx').on(table.subjectId),
    userRitualIdx: index('habits_user_ritual_idx').on(table.userId, table.ritual),
  }),
);

export const habitLogs = pgTable(
  'habit_logs',
  {
    id: uuid('id').primaryKey(),
    habitId: uuid('habit_id').notNull().references(() => habits.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    subjectId: uuid('subject_id'),
    completedDate: text('completed_date').notNull(),
    count: integer('count').notNull().default(1),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('habit_logs_user_id_idx').on(table.userId),
    habitIdIdx: index('habit_logs_habit_id_idx').on(table.habitId),
    habitDateIdx: index('habit_logs_habit_date_idx').on(table.habitId, table.completedDate),
    userDateIdx: index('habit_logs_user_date_idx').on(table.userId, table.completedDate),
  }),
);

export const cycleLogs = pgTable(
  'cycle_logs',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    subjectId: uuid('subject_id'),
    date: text('date').notNull(),
    flow: text('flow', { enum: ['none', 'spotting', 'light', 'medium', 'heavy'] }).notNull(),
    cramps: text('cramps', { enum: ['none', 'mild', 'moderate', 'severe'] }).default('none'),
    mood: text('mood'),
    symptoms: text('symptoms'),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('cycle_logs_user_id_idx').on(table.userId),
    subjectIdIdx: index('cycle_logs_subject_id_idx').on(table.subjectId),
    userDateIdx: index('cycle_logs_user_date_idx').on(table.userId, table.date),
    userSubjectDateIdx: index('cycle_logs_user_subject_date_idx').on(table.userId, table.subjectId, table.date),
  }),
);

export const mealPlans = pgTable(
  'meal_plans',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id').references(() => families.id),
    date: text('date').notNull(),
    slot: text('slot', { enum: ['breakfast', 'lunch', 'snack', 'dinner'] }).notNull(),
    title: text('title').notNull(),
    recipeId: uuid('recipe_id').references(() => recipes.id, { onDelete: 'set null' }),
    mealId: uuid('meal_id').references(() => meals.id, { onDelete: 'set null' }),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    slotValid: check('meal_plans_slot_valid', sql`${table.slot} IN ('breakfast', 'lunch', 'snack', 'dinner')`),
    familyDateIdx: index('meal_plans_family_date_idx').on(table.familyId, table.date),
    userDateIdx: index('meal_plans_user_date_idx').on(table.userId, table.date),
    mealIdIdx: index('meal_plans_meal_id_idx').on(table.mealId),
    recipeIdIdx: index('meal_plans_recipe_id_idx').on(table.recipeId),
  }),
);
// ----------------------------------------------------------------------
// RELATIONS API (PRISMA-LIKE)
// ----------------------------------------------------------------------

export const familiesRelations = relations(families, ({ many }) => ({
  users: many(users),
  dependents: many(dependents),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  family: one(families, {
    fields: [users.familyId],
    references: [families.id],
  }),
  medications: many(medications),
  medicationLogs: many(medicationLogs),
  symptoms: many(symptoms),
  symptomLogs: many(symptomLogs),
  moodLogs: many(moodLogs),
  sleepLogs: many(sleepLogs),
  appointments: many(appointments),
  events: many(events),
  tags: many(tags),
  meals: many(meals),
  recipes: many(recipes),
  activities: many(activities),
  substanceLogs: many(substanceLogs),
  biometricLogs: many(biometricLogs),
  integrations: many(integrations),
}));

export const dependentsRelations = relations(dependents, ({ one }) => ({
  family: one(families, {
    fields: [dependents.familyId],
    references: [families.id],
  }),
}));

export const tagsRelations = relations(tags, ({ one, many }) => ({
  user: one(users, { fields: [tags.userId], references: [users.id] }),
  events: many(events),
  appointments: many(appointments),
}));

export const eventsRelations = relations(events, ({ one, many }) => ({
  user: one(users, { fields: [events.userId], references: [users.id] }),
  family: one(families, { fields: [events.familyId], references: [families.id] }),
  createdBy: one(users, { fields: [events.createdByUserId], references: [users.id] }),
  tag: one(tags, { fields: [events.tagId], references: [tags.id] }),
  reactions: many(eventReactions),
  lists: many(lists),
}));

export const eventReactionsRelations = relations(eventReactions, ({ one }) => ({
  event: one(events, { fields: [eventReactions.eventId], references: [events.id] }),
  user: one(users, { fields: [eventReactions.userId], references: [users.id] }),
}));

export const medicationsRelations = relations(medications, ({ one, many }) => ({
  user: one(users, { fields: [medications.userId], references: [users.id] }),
  logs: many(medicationLogs),
}));

export const medicationLogsRelations = relations(medicationLogs, ({ one }) => ({
  medication: one(medications, { fields: [medicationLogs.medicationId], references: [medications.id] }),
  user: one(users, { fields: [medicationLogs.userId], references: [users.id] }),
  family: one(families, { fields: [medicationLogs.familyId], references: [families.id] }),
  createdBy: one(users, { fields: [medicationLogs.createdByUserId], references: [users.id] }),
}));

export const symptomsRelations = relations(symptoms, ({ one, many }) => ({
  user: one(users, { fields: [symptoms.userId], references: [users.id] }),
  logs: many(symptomLogs),
}));

export const symptomLogsRelations = relations(symptomLogs, ({ one }) => ({
  symptom: one(symptoms, { fields: [symptomLogs.symptomId], references: [symptoms.id] }),
  medicationLog: one(medicationLogs, { fields: [symptomLogs.medicationLogId], references: [medicationLogs.id] }),
  user: one(users, { fields: [symptomLogs.userId], references: [users.id] }),
  family: one(families, { fields: [symptomLogs.familyId], references: [families.id] }),
  createdBy: one(users, { fields: [symptomLogs.createdByUserId], references: [users.id] }),
}));

export const moodLogsRelations = relations(moodLogs, ({ one }) => ({
  user: one(users, { fields: [moodLogs.userId], references: [users.id] }),
  family: one(families, { fields: [moodLogs.familyId], references: [families.id] }),
  createdBy: one(users, { fields: [moodLogs.createdByUserId], references: [users.id] }),
}));

export const sleepLogsRelations = relations(sleepLogs, ({ one }) => ({
  user: one(users, { fields: [sleepLogs.userId], references: [users.id] }),
  family: one(families, { fields: [sleepLogs.familyId], references: [families.id] }),
  createdBy: one(users, { fields: [sleepLogs.createdByUserId], references: [users.id] }),
}));

export const appointmentsRelations = relations(appointments, ({ one, many }) => ({
  user: one(users, { fields: [appointments.userId], references: [users.id] }),
  family: one(families, { fields: [appointments.familyId], references: [families.id] }),
  createdBy: one(users, { fields: [appointments.createdByUserId], references: [users.id] }),
  tag: one(tags, { fields: [appointments.tagId], references: [tags.id] }),
  attachments: many(appointmentAttachments),
  prepSections: many(appointmentPrepSections),
  prepItems: many(appointmentPrepItems),
}));

export const appointmentAttachmentsRelations = relations(appointmentAttachments, ({ one }) => ({
  appointment: one(appointments, { fields: [appointmentAttachments.appointmentId], references: [appointments.id] }),
  user: one(users, { fields: [appointmentAttachments.userId], references: [users.id] }),
}));

export const appointmentPrepSectionsRelations = relations(appointmentPrepSections, ({ one, many }) => ({
  appointment: one(appointments, { fields: [appointmentPrepSections.appointmentId], references: [appointments.id] }),
  user: one(users, { fields: [appointmentPrepSections.userId], references: [users.id] }),
  items: many(appointmentPrepItems),
}));

export const appointmentPrepItemsRelations = relations(appointmentPrepItems, ({ one }) => ({
  section: one(appointmentPrepSections, { fields: [appointmentPrepItems.sectionId], references: [appointmentPrepSections.id] }),
  appointment: one(appointments, { fields: [appointmentPrepItems.appointmentId], references: [appointments.id] }),
  user: one(users, { fields: [appointmentPrepItems.userId], references: [users.id] }),
}));

export const mealsRelations = relations(meals, ({ one, many }) => ({
  user: one(users, { fields: [meals.userId], references: [users.id] }),
  family: one(families, { fields: [meals.familyId], references: [families.id] }),
  createdBy: one(users, { fields: [meals.createdByUserId], references: [users.id] }),
  items: many(mealItems),
}));

export const mealItemsRelations = relations(mealItems, ({ one }) => ({
  meal: one(meals, { fields: [mealItems.mealId], references: [meals.id] }),
  recipe: one(recipes, { fields: [mealItems.recipeId], references: [recipes.id] }),
  user: one(users, { fields: [mealItems.userId], references: [users.id] }),
}));

export const recipesRelations = relations(recipes, ({ one, many }) => ({
  user: one(users, { fields: [recipes.userId], references: [users.id] }),
  ingredients: many(recipeIngredients),
}));

export const recipeIngredientsRelations = relations(recipeIngredients, ({ one }) => ({
  recipe: one(recipes, { fields: [recipeIngredients.recipeId], references: [recipes.id] }),
}));

export const activitiesRelations = relations(activities, ({ one }) => ({
  user: one(users, { fields: [activities.userId], references: [users.id] }),
  family: one(families, { fields: [activities.familyId], references: [families.id] }),
  createdBy: one(users, { fields: [activities.createdByUserId], references: [users.id] }),
}));

export const substanceLogsRelations = relations(substanceLogs, ({ one }) => ({
  user: one(users, { fields: [substanceLogs.userId], references: [users.id] }),
  family: one(families, { fields: [substanceLogs.familyId], references: [families.id] }),
  createdBy: one(users, { fields: [substanceLogs.createdByUserId], references: [users.id] }),
}));

export const biometricLogsRelations = relations(biometricLogs, ({ one }) => ({
  user: one(users, { fields: [biometricLogs.userId], references: [users.id] }),
  family: one(families, { fields: [biometricLogs.familyId], references: [families.id] }),
  createdBy: one(users, { fields: [biometricLogs.createdByUserId], references: [users.id] }),
}));

export const listsRelations = relations(lists, ({ one, many }) => ({
  user: one(users, { fields: [lists.userId], references: [users.id] }),
  items: many(listItems),
  event: one(events, { fields: [lists.eventId], references: [events.id] }),
}));

export const listItemsRelations = relations(listItems, ({ one }) => ({
  list: one(lists, { fields: [listItems.listId], references: [lists.id] }),
  user: one(users, { fields: [listItems.userId], references: [users.id] }),
}));

export const integrationsRelations = relations(integrations, ({ one }) => ({
  user: one(users, { fields: [integrations.userId], references: [users.id] }),
}));

export const financeCategoriesRelations = relations(financeCategories, ({ one, many }) => ({
  user: one(users, { fields: [financeCategories.userId], references: [users.id] }),
  family: one(families, { fields: [financeCategories.familyId], references: [families.id] }),
  transactions: many(financeTransactions),
  recurringBills: many(financeRecurringBills),
  debts: many(financeDebts),
}));

export const financeTransactionsRelations = relations(financeTransactions, ({ one }) => ({
  user: one(users, { fields: [financeTransactions.userId], references: [users.id] }),
  family: one(families, { fields: [financeTransactions.familyId], references: [families.id] }),
  createdBy: one(users, { fields: [financeTransactions.createdByUserId], references: [users.id] }),
  category: one(financeCategories, { fields: [financeTransactions.categoryId], references: [financeCategories.id] }),
}));

export const financeRecurringBillsRelations = relations(financeRecurringBills, ({ one, many }) => ({
  user: one(users, { fields: [financeRecurringBills.userId], references: [users.id] }),
  family: one(families, { fields: [financeRecurringBills.familyId], references: [families.id] }),
  category: one(financeCategories, { fields: [financeRecurringBills.categoryId], references: [financeCategories.id] }),
  skips: many(financeRecurringBillSkips),
}));

export const financeRecurringBillSkipsRelations = relations(financeRecurringBillSkips, ({ one }) => ({
  user: one(users, { fields: [financeRecurringBillSkips.userId], references: [users.id] }),
  recurringBill: one(financeRecurringBills, {
    fields: [financeRecurringBillSkips.recurringBillId],
    references: [financeRecurringBills.id],
  }),
}));

export const financeDebtsRelations = relations(financeDebts, ({ one }) => ({
  user: one(users, { fields: [financeDebts.userId], references: [users.id] }),
  family: one(families, { fields: [financeDebts.familyId], references: [families.id] }),
  category: one(financeCategories, { fields: [financeDebts.categoryId], references: [financeCategories.id] }),
}));

export const financeBudgetsRelations = relations(financeBudgets, ({ one }) => ({
  user: one(users, { fields: [financeBudgets.userId], references: [users.id] }),
  family: one(families, { fields: [financeBudgets.familyId], references: [families.id] }),
}));

export const routineBlocksRelations = relations(routineBlocks, ({ one }) => ({
  user: one(users, { fields: [routineBlocks.userId], references: [users.id] }),
}));

export const habitsRelations = relations(habits, ({ one, many }) => ({
  user: one(users, { fields: [habits.userId], references: [users.id] }),
  logs: many(habitLogs),
}));

export const habitLogsRelations = relations(habitLogs, ({ one }) => ({
  habit: one(habits, { fields: [habitLogs.habitId], references: [habits.id] }),
  user: one(users, { fields: [habitLogs.userId], references: [users.id] }),
}));

export const cycleLogsRelations = relations(cycleLogs, ({ one }) => ({
  user: one(users, { fields: [cycleLogs.userId], references: [users.id] }),
}));

export const mealPlansRelations = relations(mealPlans, ({ one }) => ({
  user: one(users, { fields: [mealPlans.userId], references: [users.id] }),
  family: one(families, { fields: [mealPlans.familyId], references: [families.id] }),
  recipe: one(recipes, { fields: [mealPlans.recipeId], references: [recipes.id] }),
  meal: one(meals, { fields: [mealPlans.mealId], references: [meals.id] }),
}));

export const userPreferences = pgTable(
  'user_preferences',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    subjectId: uuid('subject_id'),
    homeWidgets: jsonb('home_widgets')
      .$type<HomeWidgetConfig[]>()
      .notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('user_preferences_user_id_idx').on(table.userId),
    subjectIdIdx: index('user_preferences_subject_id_idx').on(table.subjectId),
    userSubjectIdx: index('user_preferences_user_subject_idx').on(table.userId, table.subjectId),
  }),
);

export const userPreferencesRelations = relations(userPreferences, ({ one }) => ({
  user: one(users, { fields: [userPreferences.userId], references: [users.id] }),
}));

export const plants = pgTable(
  'plants',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id').references(() => families.id),
    createdByUserId: uuid('created_by_user_id').references(() => users.id),
    name: text('name').notNull(),
    species: text('species'),
    environment: text('environment', { enum: ['indoor', 'outdoor'] }).notNull().default('indoor'),
    startedAt: text('started_at').notNull(),
    coverPhotoUrl: text('cover_photo_url'),
    phase: text('phase', {
      enum: ['germination', 'seedling', 'vegetative', 'flowering', 'harvested', 'archived'],
    })
      .notNull()
      .default('germination'),
    phaseStartedAt: text('phase_started_at').notNull(),
    photoperiod: text('photoperiod', {
      enum: ['18/6', '12/12', '20/4', '24/0', 'natural', 'custom'],
    })
      .notNull()
      .default('18/6'),
    customPhotoperiod: text('custom_photoperiod'),
    ledOnTime: text('led_on_time'),
    ledOffTime: text('led_off_time'),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => ({
    environmentValid: check(
      'plants_environment_valid',
      sql`${table.environment} IN ('indoor', 'outdoor')`,
    ),
    phaseValid: check(
      'plants_phase_valid',
      sql`${table.phase} IN ('germination', 'seedling', 'vegetative', 'flowering', 'harvested', 'archived')`,
    ),
    photoperiodValid: check(
      'plants_photoperiod_valid',
      sql`${table.photoperiod} IN ('18/6', '12/12', '20/4', '24/0', 'natural', 'custom')`,
    ),
    userIdIdx: index('plants_user_id_idx').on(table.userId),
    familyIdIdx: index('plants_family_id_idx').on(table.familyId),
    phaseIdx: index('plants_phase_idx').on(table.phase),
  }),
);

export const plantLogs = pgTable(
  'plant_logs',
  {
    id: uuid('id').primaryKey(),
    plantId: uuid('plant_id').notNull().references(() => plants.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id').references(() => families.id),
    createdByUserId: uuid('created_by_user_id').references(() => users.id),
    eventType: text('event_type', {
      enum: ['watering', 'nutrient', 'led_on', 'led_off', 'pruning', 'photo_update'],
    }).notNull(),
    plantPhase: text('plant_phase', {
      enum: ['germination', 'seedling', 'vegetative', 'flowering', 'harvested', 'archived'],
    }).notNull(),
    loggedAt: text('logged_at').notNull(),
    waterVolumeMl: integer('water_volume_ml'),
    nutrientName: text('nutrient_name'),
    nutrientDosage: text('nutrient_dosage'),
    pruningAction: text('pruning_action'),
    heightCm: doublePrecision('height_cm'),
    photoUrl: text('photo_url'),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    eventTypeValid: check(
      'plant_logs_event_type_valid',
      sql`${table.eventType} IN ('watering', 'nutrient', 'led_on', 'led_off', 'pruning', 'photo_update')`,
    ),
    plantPhaseValid: check(
      'plant_logs_plant_phase_valid',
      sql`${table.plantPhase} IN ('germination', 'seedling', 'vegetative', 'flowering', 'harvested', 'archived')`,
    ),
    plantIdLoggedAtIdx: index('plant_logs_plant_id_logged_at_idx').on(table.plantId, table.loggedAt),
    userIdIdx: index('plant_logs_user_id_idx').on(table.userId),
    familyIdIdx: index('plant_logs_family_id_idx').on(table.familyId),
    eventTypeIdx: index('plant_logs_event_type_idx').on(table.eventType),
  }),
);

export const plantsRelations = relations(plants, ({ one, many }) => ({
  user: one(users, { fields: [plants.userId], references: [users.id] }),
  family: one(families, { fields: [plants.familyId], references: [families.id] }),
  createdBy: one(users, { fields: [plants.createdByUserId], references: [users.id] }),
  logs: many(plantLogs),
}));

export const plantLogsRelations = relations(plantLogs, ({ one }) => ({
  plant: one(plants, { fields: [plantLogs.plantId], references: [plants.id] }),
  user: one(users, { fields: [plantLogs.userId], references: [users.id] }),
  family: one(families, { fields: [plantLogs.familyId], references: [families.id] }),
  createdBy: one(users, { fields: [plantLogs.createdByUserId], references: [users.id] }),
}));

