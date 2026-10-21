import {
  check,
  index,
  integer,
  real,
  sqliteTable,
  text,
} from 'drizzle-orm/sqlite-core';
import { relations, sql } from 'drizzle-orm';

export const families = sqliteTable('families', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  createdAt: text('created_at').notNull(),
});

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  familyId: text('family_id').references(() => families.id),
  name: text('name').notNull(),
  role: text('role', { enum: ['admin', 'member'] }).default('member').notNull(),
  avatarUrl: text('avatar_url'),
  createdAt: text('created_at').notNull(),
});

export const dependents = sqliteTable('dependents', {
  id: text('id').primaryKey(),
  familyId: text('family_id').notNull().references(() => families.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  type: text('type', { enum: ['child', 'pet'] }).notNull(),
  avatarUrl: text('avatar_url'),
  createdAt: text('created_at').notNull(),
});

export const tags = sqliteTable(
  'tags',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    color: text('color').notNull(),
    emoji: text('emoji'),
    isSystem: integer('is_system', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('tags_user_id_idx').on(table.userId),
    userNameIdx: index('tags_user_name_idx').on(table.userId, table.name),
  }),
);

export const events = sqliteTable(
  'events',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: text('family_id').references(() => families.id),
    createdByUserId: text('created_by_user_id').references(() => users.id),
    subjectId: text('subject_id'),
    tagId: text('tag_id').references(() => tags.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    description: text('description'),
    location: text('location'),
    startTime: text('start_time').notNull(),
    endTime: text('end_time').notNull(),
    isAllDay: integer('is_all_day', { mode: 'boolean' }).notNull().default(false),
    recurrenceRule: text('recurrence_rule'),
    isRecurring: integer('is_recurring', { mode: 'boolean' }).notNull().default(false),
    recurringEventId: text('recurring_event_id'),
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

export const eventReactions = sqliteTable(
  'event_reactions',
  {
    id: text('id').primaryKey(),
    eventId: text('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    emoji: text('emoji').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    eventIdIdx: index('event_reactions_event_id_idx').on(table.eventId),
    userIdIdx: index('event_reactions_user_id_idx').on(table.userId),
    uniqueReaction: index('event_reactions_unique_idx').on(table.eventId, table.userId, table.emoji),
  }),
);

export const medications = sqliteTable(
  'medications',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    subjectId: text('subject_id'),
    name: text('name').notNull(),
    dosage: text('dosage').notNull(),
    scheduledTime: text('scheduled_time').notNull().default(''),
    dosesPerDay: integer('doses_per_day').notNull().default(1),
    isAsNeeded: integer('is_as_needed', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('medications_user_id_idx').on(table.userId),
  }),
);

export const medicationLogs = sqliteTable(
  'medication_logs',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: text('family_id').references(() => families.id),
    createdByUserId: text('created_by_user_id').references(() => users.id),
    subjectId: text('subject_id'),
    medicationId: text('medication_id').notNull().references(() => medications.id, { onDelete: 'cascade' }),
    takenAt: text('taken_at').notNull(),
    notes: text('notes'),
  },
  (table) => ({
    userTakenAtIdx: index('medication_logs_user_taken_at_idx').on(table.userId, table.takenAt),
    medicationIdIdx: index('medication_logs_medication_id_idx').on(table.medicationId),
    subjectIdIdx: index('medication_logs_subject_id_idx').on(table.subjectId),
  }),
);

export const symptoms = sqliteTable(
  'symptoms',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    subjectId: text('subject_id'),
    name: text('name').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('symptoms_user_id_idx').on(table.userId),
    userNameIdx: index('symptoms_user_name_idx').on(table.userId, table.name),
  }),
);

export const symptomLogs = sqliteTable(
  'symptom_logs',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: text('family_id').references(() => families.id),
    createdByUserId: text('created_by_user_id').references(() => users.id),
    subjectId: text('subject_id'),
    symptomId: text('symptom_id').notNull().references(() => symptoms.id, { onDelete: 'cascade' }),
    intensity: integer('intensity').notNull(),
    loggedAt: text('logged_at').notNull(),
    medicationLogId: text('medication_log_id').references(() => medicationLogs.id, { onDelete: 'set null' }),
    notes: text('notes'),
  },
  (table) => ({
    intensityRange: check('symptom_logs_intensity_range', sql`${table.intensity} BETWEEN 1 AND 5`),
    userLoggedAtIdx: index('symptom_logs_user_logged_at_idx').on(table.userId, table.loggedAt),
    symptomIdIdx: index('symptom_logs_symptom_id_idx').on(table.symptomId),
    subjectIdIdx: index('symptom_logs_subject_id_idx').on(table.subjectId),
  }),
);

export const moodLogs = sqliteTable(
  'mood_logs',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: text('family_id').references(() => families.id),
    createdByUserId: text('created_by_user_id').references(() => users.id),
    subjectId: text('subject_id'),
    score: integer('score').notNull(),
    label: text('label'),
    tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default([]),
    notes: text('notes'),
    loggedAt: text('logged_at').notNull(),
    sentToPsychologist: integer('sent_to_psychologist', { mode: 'boolean' }).notNull().default(false),
    humanTrackSyncedAt: text('humantrack_synced_at'),
    psychologistNote: text('psychologist_note'),
  },
  (table) => ({
    scoreRange: check('mood_logs_score_range', sql`${table.score} BETWEEN -5 AND 5`),
    userLoggedAtIdx: index('mood_logs_user_logged_at_idx').on(table.userId, table.loggedAt),
    subjectIdIdx: index('mood_logs_subject_id_idx').on(table.subjectId),
  }),
);

export const sleepLogs = sqliteTable(
  'sleep_logs',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: text('family_id').references(() => families.id),
    createdByUserId: text('created_by_user_id').references(() => users.id),
    subjectId: text('subject_id'),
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

export const appointments = sqliteTable(
  'appointments',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: text('family_id').references(() => families.id),
    createdByUserId: text('created_by_user_id').references(() => users.id),
    subjectId: text('subject_id'),
    tagId: text('tag_id').references(() => tags.id, { onDelete: 'set null' }),
    specialty: text('specialty').notNull(),
    professionalName: text('professional_name').notNull(),
    appointmentAt: text('appointment_at').notNull(),
    endTime: text('end_time'),
    status: text('status', { enum: ['scheduled', 'completed', 'cancelled', 'draft'] }).notNull().default('scheduled'),
    preNotes: text('pre_notes'),
    postNotes: text('post_notes'),
    returnDate: text('return_date'),
    recurrenceRule: text('recurrence_rule'),
    isRecurring: integer('is_recurring', { mode: 'boolean' }).notNull().default(false),
    recurringAppointmentId: text('recurring_appointment_id'),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    statusValid: check('appointments_status_valid', sql`${table.status} IN ('scheduled', 'completed', 'cancelled', 'draft')`),
    userAppointmentAtIdx: index('appointments_user_appointment_at_idx').on(table.userId, table.appointmentAt),
    subjectIdIdx: index('appointments_subject_id_idx').on(table.subjectId),
    tagIdIdx: index('appointments_tag_id_idx').on(table.tagId),
    recurringAppointmentIdIdx: index('appointments_recurring_appointment_id_idx').on(table.recurringAppointmentId),
  }),
);

export const appointmentAttachments = sqliteTable(
  'appointment_attachments',
  {
    id: text('id').primaryKey(),
    appointmentId: text('appointment_id').notNull().references(() => appointments.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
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

export const meals = sqliteTable(
  'meals',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: text('family_id').references(() => families.id),
    createdByUserId: text('created_by_user_id').references(() => users.id),
    subjectId: text('subject_id'),
    category: text('category', { enum: ['breakfast', 'lunch', 'dinner', 'snack'] }).notNull(),
    description: text('description').notNull(),
    tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default([]),
    photoPath: text('photo_path'),
    eatenAt: text('eaten_at').notNull(),
  },
  (table) => ({
    categoryValid: check('meals_category_valid', sql`${table.category} IN ('breakfast', 'lunch', 'dinner', 'snack')`),
    userEatenAtIdx: index('meals_user_eaten_at_idx').on(table.userId, table.eatenAt),
    subjectIdIdx: index('meals_subject_id_idx').on(table.subjectId),
  }),
);

export const mealItems = sqliteTable(
  'meal_items',
  {
    id: text('id').primaryKey(),
    mealId: text('meal_id').notNull().references(() => meals.id, { onDelete: 'cascade' }),
    recipeId: text('recipe_id').references(() => recipes.id, { onDelete: 'set null' }),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    amount: real('amount').notNull(),
    unit: text('unit', { enum: ['g', 'ml', 'unit', 'portion', 'tbsp', 'tsp', 'cup'] }).notNull(),
  },
  (table) => ({
    mealIdIdx: index('meal_items_meal_id_idx').on(table.mealId),
    recipeIdIdx: index('meal_items_recipe_id_idx').on(table.recipeId),
    userIdIdx: index('meal_items_user_id_idx').on(table.userId),
  }),
);

export const recipes = sqliteTable(
  'recipes',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description'),
    instructions: text('instructions'),
    servings: real('servings').notNull().default(1),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('recipes_user_id_idx').on(table.userId),
  }),
);

export const recipeIngredients = sqliteTable(
  'recipe_ingredients',
  {
    id: text('id').primaryKey(),
    recipeId: text('recipe_id').notNull().references(() => recipes.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    amount: real('amount').notNull(),
    unit: text('unit', { enum: ['g', 'ml', 'unit', 'portion', 'tbsp', 'tsp', 'cup'] }).notNull(),
  },
  (table) => ({
    recipeIdIdx: index('recipe_ingredients_recipe_id_idx').on(table.recipeId),
  }),
);

export const activities = sqliteTable(
  'activities',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: text('family_id').references(() => families.id),
    createdByUserId: text('created_by_user_id').references(() => users.id),
    subjectId: text('subject_id'),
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

export const substanceLogs = sqliteTable(
  'substance_logs',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: text('family_id').references(() => families.id),
    createdByUserId: text('created_by_user_id').references(() => users.id),
    subjectId: text('subject_id'),
    name: text('name').notNull(),
    amount: integer('amount').notNull(),
    unit: text('unit').notNull(),
    consumptionMethod: text('consumption_method'),
    effects: text('effects', { mode: 'json' }).$type<string[]>().notNull().default([]),
    loggedAt: text('logged_at').notNull(),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    userLoggedAtIdx: index('substance_logs_user_logged_at_idx').on(table.userId, table.loggedAt),
    subjectIdIdx: index('substance_logs_subject_id_idx').on(table.subjectId),
  }),
);

export const biometricLogs = sqliteTable(
  'biometric_logs',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: text('family_id').references(() => families.id),
    createdByUserId: text('created_by_user_id').references(() => users.id),
    subjectId: text('subject_id'),
    weight: real('weight'),
    height: real('height'),
    loggedAt: text('logged_at').notNull(),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    userLoggedAtIdx: index('biometric_logs_user_logged_at_idx').on(table.userId, table.loggedAt),
    subjectIdIdx: index('biometric_logs_subject_id_idx').on(table.subjectId),
  }),
);

export const lists = sqliteTable(
  'lists',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    subjectId: text('subject_id'),
    eventId: text('event_id').references(() => events.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    visibility: text('visibility', { enum: ['personal', 'public'] }).notNull().default('personal'),
    notes: text('notes').notNull().default(''),
    isFeatured: integer('is_featured', { mode: 'boolean' }).notNull().default(false),
    isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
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

export const listItems = sqliteTable(
  'list_items',
  {
    id: text('id').primaryKey(),
    listId: text('list_id').notNull().references(() => lists.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    body: text('body').notNull(),
    checked: integer('checked', { mode: 'boolean' }).notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => ({
    listIdIdx: index('list_items_list_id_idx').on(table.listId),
    userIdIdx: index('list_items_user_id_idx').on(table.userId),
  }),
);

export const integrations = sqliteTable(
  'integrations',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    provider: text('provider').notNull(),
    enabled: integer('enabled', { mode: 'boolean' }).notNull().default(false),
    config: text('config', { mode: 'json' }).$type<Record<string, any>>().notNull().default({}),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => ({
    userIdProviderIdx: index('integrations_user_id_provider_idx').on(table.userId, table.provider),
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
}));

export const appointmentAttachmentsRelations = relations(appointmentAttachments, ({ one }) => ({
  appointment: one(appointments, { fields: [appointmentAttachments.appointmentId], references: [appointments.id] }),
  user: one(users, { fields: [appointmentAttachments.userId], references: [users.id] }),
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

// ==========================================
// MÓDULO FINANCEIRO FAMILIAR (Issue #98)
// ==========================================

export const financeCategories = sqliteTable('finance_categories', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  familyId: text('family_id').references(() => families.id),
  name: text('name').notNull(),
  color: text('color').notNull().default('indigo'),
  icon: text('icon').notNull().default('Tag'),
  type: text('type', { enum: ['expense', 'income'] }).notNull().default('expense'),
  isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull(),
});

export const financeTransactions = sqliteTable('finance_transactions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  familyId: text('family_id').references(() => families.id),
  createdByUserId: text('created_by_user_id').references(() => users.id),
  subjectId: text('subject_id'),
  categoryId: text('category_id').references(() => financeCategories.id),
  type: text('type', { enum: ['expense', 'income'] }).notNull().default('expense'),
  amount: integer('amount').notNull(), // Em centavos
  description: text('description').notNull(),
  paymentMethod: text('payment_method', { enum: ['pix', 'credit_card', 'debit_card', 'meal_voucher', 'cash'] }).notNull(),
  authorName: text('author_name'),
  recurringBillId: text('recurring_bill_id'),
  debtId: text('debt_id'),
  transactionDate: text('transaction_date').notNull(),
  createdAt: text('created_at').notNull(),
});

export const financeRecurringBills = sqliteTable('finance_recurring_bills', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  familyId: text('family_id').references(() => families.id),
  categoryId: text('category_id').references(() => financeCategories.id),
  title: text('title').notNull(),
  expectedAmount: integer('expected_amount').notNull(), // Em centavos
  dueDay: integer('due_day').notNull(),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull(),
});

export const financeDebts = sqliteTable('finance_debts', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  familyId: text('family_id').references(() => families.id),
  categoryId: text('category_id').references(() => financeCategories.id),
  title: text('title').notNull(),
  creditor: text('creditor').notNull(),
  type: text('type').notNull().default('installments'),
  installmentAmount: integer('installment_amount').notNull(), // Em centavos
  totalInstallments: integer('total_installments').notNull(),
  paidInstallments: integer('paid_installments').notNull().default(0),
  totalAmount: integer('total_amount'), // Em centavos (para tipo 'free' ou total do contrato)
  paidAmount: integer('paid_amount').notNull().default(0), // Em centavos (amortização prévia / entrada no modo livre)
  startMonthYear: text('start_month_year').notNull(),
  dueDay: integer('due_day').notNull().default(10),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull(),
});

export const financeBudgets = sqliteTable('finance_budgets', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  familyId: text('family_id').references(() => families.id),
  monthYear: text('month_year').notNull(),
  totalIncomeTarget: integer('total_income_target').notNull(), // Em centavos
  categoryCaps: text('category_caps').notNull(), // JSON serializado: Record<string, number>
  createdAt: text('created_at').notNull(),
});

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

export const financeRecurringBillsRelations = relations(financeRecurringBills, ({ one }) => ({
  user: one(users, { fields: [financeRecurringBills.userId], references: [users.id] }),
  family: one(families, { fields: [financeRecurringBills.familyId], references: [families.id] }),
  category: one(financeCategories, { fields: [financeRecurringBills.categoryId], references: [financeCategories.id] }),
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

export const routineBlocks = sqliteTable(
  'routine_blocks',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    subjectId: text('subject_id'),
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

export const routineBlocksRelations = relations(routineBlocks, ({ one }) => ({
  user: one(users, { fields: [routineBlocks.userId], references: [users.id] }),
}));

export const habits = sqliteTable(
  'habits',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    subjectId: text('subject_id'),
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
    isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    userIdIdx: index('habits_user_id_idx').on(table.userId),
    subjectIdIdx: index('habits_subject_id_idx').on(table.subjectId),
    userRitualIdx: index('habits_user_ritual_idx').on(table.userId, table.ritual),
  }),
);

export const habitLogs = sqliteTable(
  'habit_logs',
  {
    id: text('id').primaryKey(),
    habitId: text('habit_id').notNull().references(() => habits.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    subjectId: text('subject_id'),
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

export const habitsRelations = relations(habits, ({ one, many }) => ({
  user: one(users, { fields: [habits.userId], references: [users.id] }),
  logs: many(habitLogs),
}));

export const habitLogsRelations = relations(habitLogs, ({ one }) => ({
  habit: one(habits, { fields: [habitLogs.habitId], references: [habits.id] }),
  user: one(users, { fields: [habitLogs.userId], references: [users.id] }),
}));


export const cycleLogs = sqliteTable(
  'cycle_logs',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    subjectId: text('subject_id'),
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

export const cycleLogsRelations = relations(cycleLogs, ({ one }) => ({
  user: one(users, { fields: [cycleLogs.userId], references: [users.id] }),
}));


export const mealPlans = sqliteTable(
  'meal_plans',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    familyId: text('family_id').references(() => families.id),
    date: text('date').notNull(),
    slot: text('slot', { enum: ['breakfast', 'lunch', 'snack', 'dinner'] }).notNull(),
    title: text('title').notNull(),
    recipeId: text('recipe_id').references(() => recipes.id, { onDelete: 'set null' }),
    mealId: text('meal_id').references(() => meals.id, { onDelete: 'set null' }),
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

export const mealPlansRelations = relations(mealPlans, ({ one }) => ({
  user: one(users, { fields: [mealPlans.userId], references: [users.id] }),
  family: one(families, { fields: [mealPlans.familyId], references: [families.id] }),
  recipe: one(recipes, { fields: [mealPlans.recipeId], references: [recipes.id] }),
  meal: one(meals, { fields: [mealPlans.mealId], references: [meals.id] }),
}));
