import {
  check,
  index,
  integer,
  sqliteTable,
  text,
} from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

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
  createdAt: text('created_at').notNull(),
});

export const dependents = sqliteTable('dependents', {
  id: text('id').primaryKey(),
  familyId: text('family_id').notNull().references(() => families.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  type: text('type', { enum: ['child', 'pet'] }).notNull(),
  createdAt: text('created_at').notNull(),
});

export const medications = sqliteTable(
  'medications',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    subjectId: text('subject_id'),
    name: text('name').notNull(),
    dosage: text('dosage').notNull(),
    scheduledTime: text('scheduled_time').notNull(),
    dosesPerDay: integer('doses_per_day').notNull().default(1),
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
    specialty: text('specialty').notNull(),
    professionalName: text('professional_name').notNull(),
    appointmentAt: text('appointment_at').notNull(),
    status: text('status', { enum: ['scheduled', 'completed', 'cancelled'] }).notNull().default('scheduled'),
    preNotes: text('pre_notes'),
    postNotes: text('post_notes'),
    returnDate: text('return_date'),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    statusValid: check('appointments_status_valid', sql`${table.status} IN ('scheduled', 'completed', 'cancelled')`),
    userAppointmentAtIdx: index('appointments_user_appointment_at_idx').on(table.userId, table.appointmentAt),
    subjectIdIdx: index('appointments_subject_id_idx').on(table.subjectId),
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
    photoPath: text('photo_path'),
    eatenAt: text('eaten_at').notNull(),
  },
  (table) => ({
    categoryValid: check('meals_category_valid', sql`${table.category} IN ('breakfast', 'lunch', 'dinner', 'snack')`),
    userEatenAtIdx: index('meals_user_eaten_at_idx').on(table.userId, table.eatenAt),
    subjectIdIdx: index('meals_subject_id_idx').on(table.subjectId),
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
