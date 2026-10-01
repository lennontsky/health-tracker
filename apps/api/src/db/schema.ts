import {
  check,
  index,
  integer,
  sqliteTable,
  text,
} from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  createdAt: text('created_at').notNull(),
});

export const medications = sqliteTable(
  'medications',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    dosage: text('dosage').notNull(),
    scheduledTime: text('scheduled_time').notNull(),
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
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    medicationId: text('medication_id')
      .notNull()
      .references(() => medications.id, { onDelete: 'cascade' }),
    takenAt: text('taken_at').notNull(),
    notes: text('notes'),
  },
  (table) => ({
    userTakenAtIdx: index('medication_logs_user_taken_at_idx').on(
      table.userId,
      table.takenAt,
    ),
    medicationIdIdx: index('medication_logs_medication_id_idx').on(
      table.medicationId,
    ),
  }),
);

export const symptoms = sqliteTable(
  'symptoms',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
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
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    symptomId: text('symptom_id')
      .notNull()
      .references(() => symptoms.id, { onDelete: 'cascade' }),
    intensity: integer('intensity').notNull(),
    loggedAt: text('logged_at').notNull(),
    medicationLogId: text('medication_log_id').references(
      () => medicationLogs.id,
      { onDelete: 'set null' },
    ),
    notes: text('notes'),
  },
  (table) => ({
    intensityRange: check(
      'symptom_logs_intensity_range',
      sql`${table.intensity} BETWEEN 1 AND 5`,
    ),
    userLoggedAtIdx: index('symptom_logs_user_logged_at_idx').on(
      table.userId,
      table.loggedAt,
    ),
    symptomIdIdx: index('symptom_logs_symptom_id_idx').on(table.symptomId),
  }),
);

export const moodLogs = sqliteTable(
  'mood_logs',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    score: integer('score').notNull(),
    label: text('label'),
    tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default([]),
    notes: text('notes'),
    loggedAt: text('logged_at').notNull(),
  },
  (table) => ({
    scoreRange: check(
      'mood_logs_score_range',
      sql`${table.score} BETWEEN -5 AND 5`,
    ),
    userLoggedAtIdx: index('mood_logs_user_logged_at_idx').on(
      table.userId,
      table.loggedAt,
    ),
  }),
);

export const sleepLogs = sqliteTable(
  'sleep_logs',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    startTime: text('start_time').notNull(),
    endTime: text('end_time').notNull(),
    quality: integer('quality').notNull(),
    notes: text('notes'),
  },
  (table) => ({
    qualityRange: check(
      'sleep_logs_quality_range',
      sql`${table.quality} BETWEEN 1 AND 5`,
    ),
    timeOrder: check(
      'sleep_logs_time_order',
      sql`${table.endTime} > ${table.startTime}`,
    ),
    userStartTimeIdx: index('sleep_logs_user_start_time_idx').on(
      table.userId,
      table.startTime,
    ),
  }),
);

export const appointments = sqliteTable(
  'appointments',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    specialty: text('specialty').notNull(),
    professionalName: text('professional_name').notNull(),
    appointmentAt: text('appointment_at').notNull(),
    status: text('status', {
      enum: ['scheduled', 'completed', 'cancelled'],
    })
      .notNull()
      .default('scheduled'),
    preNotes: text('pre_notes'),
    postNotes: text('post_notes'),
    returnDate: text('return_date'),
    createdAt: text('created_at').notNull(),
  },
  (table) => ({
    statusValid: check(
      'appointments_status_valid',
      sql`${table.status} IN ('scheduled', 'completed', 'cancelled')`,
    ),
    userAppointmentAtIdx: index('appointments_user_appointment_at_idx').on(
      table.userId,
      table.appointmentAt,
    ),
  }),
);

export const meals = sqliteTable(
  'meals',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    category: text('category', {
      enum: ['breakfast', 'lunch', 'dinner', 'snack'],
    }).notNull(),
    description: text('description').notNull(),
    photoPath: text('photo_path'),
    eatenAt: text('eaten_at').notNull(),
  },
  (table) => ({
    categoryValid: check(
      'meals_category_valid',
      sql`${table.category} IN ('breakfast', 'lunch', 'dinner', 'snack')`,
    ),
    userEatenAtIdx: index('meals_user_eaten_at_idx').on(
      table.userId,
      table.eatenAt,
    ),
  }),
);
