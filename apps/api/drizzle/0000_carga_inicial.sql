CREATE TABLE `activities` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`family_id` text,
	`created_by_user_id` text,
	`subject_id` text,
	`title` text NOT NULL,
	`category` text NOT NULL,
	`impact` text NOT NULL,
	`logged_at` text NOT NULL,
	`duration_minutes` integer,
	`notes` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "activities_category_valid" CHECK("activities"."category" IN ('social', 'work', 'exercise', 'hobby', 'other')),
	CONSTRAINT "activities_impact_valid" CHECK("activities"."impact" IN ('positive', 'neutral', 'negative'))
);
--> statement-breakpoint
CREATE INDEX `activities_user_logged_at_idx` ON `activities` (`user_id`,`logged_at`);--> statement-breakpoint
CREATE INDEX `activities_subject_id_idx` ON `activities` (`subject_id`);--> statement-breakpoint
CREATE TABLE `appointment_attachments` (
	`id` text PRIMARY KEY NOT NULL,
	`appointment_id` text NOT NULL,
	`user_id` text NOT NULL,
	`file_name` text NOT NULL,
	`file_path` text NOT NULL,
	`file_type` text NOT NULL,
	`file_size` integer NOT NULL,
	`category` text DEFAULT 'prescription' NOT NULL,
	`expires_at` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`appointment_id`) REFERENCES `appointments`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `appointment_attachments_appointment_id_idx` ON `appointment_attachments` (`appointment_id`);--> statement-breakpoint
CREATE INDEX `appointment_attachments_user_id_idx` ON `appointment_attachments` (`user_id`);--> statement-breakpoint
CREATE TABLE `appointments` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`family_id` text,
	`created_by_user_id` text,
	`subject_id` text,
	`specialty` text NOT NULL,
	`professional_name` text NOT NULL,
	`appointment_at` text NOT NULL,
	`status` text DEFAULT 'scheduled' NOT NULL,
	`pre_notes` text,
	`post_notes` text,
	`return_date` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "appointments_status_valid" CHECK("appointments"."status" IN ('scheduled', 'completed', 'cancelled'))
);
--> statement-breakpoint
CREATE INDEX `appointments_user_appointment_at_idx` ON `appointments` (`user_id`,`appointment_at`);--> statement-breakpoint
CREATE INDEX `appointments_subject_id_idx` ON `appointments` (`subject_id`);--> statement-breakpoint
CREATE TABLE `dependents` (
	`id` text PRIMARY KEY NOT NULL,
	`family_id` text NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `families` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `meals` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`family_id` text,
	`created_by_user_id` text,
	`subject_id` text,
	`category` text NOT NULL,
	`description` text NOT NULL,
	`photo_path` text,
	`eaten_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "meals_category_valid" CHECK("meals"."category" IN ('breakfast', 'lunch', 'dinner', 'snack'))
);
--> statement-breakpoint
CREATE INDEX `meals_user_eaten_at_idx` ON `meals` (`user_id`,`eaten_at`);--> statement-breakpoint
CREATE INDEX `meals_subject_id_idx` ON `meals` (`subject_id`);--> statement-breakpoint
CREATE TABLE `medication_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`family_id` text,
	`created_by_user_id` text,
	`subject_id` text,
	`medication_id` text NOT NULL,
	`taken_at` text NOT NULL,
	`notes` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`medication_id`) REFERENCES `medications`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `medication_logs_user_taken_at_idx` ON `medication_logs` (`user_id`,`taken_at`);--> statement-breakpoint
CREATE INDEX `medication_logs_medication_id_idx` ON `medication_logs` (`medication_id`);--> statement-breakpoint
CREATE INDEX `medication_logs_subject_id_idx` ON `medication_logs` (`subject_id`);--> statement-breakpoint
CREATE TABLE `medications` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`subject_id` text,
	`name` text NOT NULL,
	`dosage` text NOT NULL,
	`scheduled_time` text NOT NULL,
	`doses_per_day` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `medications_user_id_idx` ON `medications` (`user_id`);--> statement-breakpoint
CREATE TABLE `mood_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`family_id` text,
	`created_by_user_id` text,
	`subject_id` text,
	`score` integer NOT NULL,
	`label` text,
	`tags` text DEFAULT '[]' NOT NULL,
	`notes` text,
	`logged_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "mood_logs_score_range" CHECK("mood_logs"."score" BETWEEN -5 AND 5)
);
--> statement-breakpoint
CREATE INDEX `mood_logs_user_logged_at_idx` ON `mood_logs` (`user_id`,`logged_at`);--> statement-breakpoint
CREATE INDEX `mood_logs_subject_id_idx` ON `mood_logs` (`subject_id`);--> statement-breakpoint
CREATE TABLE `sleep_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`family_id` text,
	`created_by_user_id` text,
	`subject_id` text,
	`start_time` text NOT NULL,
	`end_time` text NOT NULL,
	`quality` integer NOT NULL,
	`notes` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "sleep_logs_quality_range" CHECK("sleep_logs"."quality" BETWEEN 1 AND 5),
	CONSTRAINT "sleep_logs_time_order" CHECK("sleep_logs"."end_time" > "sleep_logs"."start_time")
);
--> statement-breakpoint
CREATE INDEX `sleep_logs_user_start_time_idx` ON `sleep_logs` (`user_id`,`start_time`);--> statement-breakpoint
CREATE INDEX `sleep_logs_subject_id_idx` ON `sleep_logs` (`subject_id`);--> statement-breakpoint
CREATE TABLE `substance_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`family_id` text,
	`created_by_user_id` text,
	`subject_id` text,
	`name` text NOT NULL,
	`amount` integer NOT NULL,
	`unit` text NOT NULL,
	`consumption_method` text,
	`effects` text DEFAULT '[]' NOT NULL,
	`logged_at` text NOT NULL,
	`notes` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `substance_logs_user_logged_at_idx` ON `substance_logs` (`user_id`,`logged_at`);--> statement-breakpoint
CREATE INDEX `substance_logs_subject_id_idx` ON `substance_logs` (`subject_id`);--> statement-breakpoint
CREATE TABLE `symptom_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`family_id` text,
	`created_by_user_id` text,
	`subject_id` text,
	`symptom_id` text NOT NULL,
	`intensity` integer NOT NULL,
	`logged_at` text NOT NULL,
	`medication_log_id` text,
	`notes` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`symptom_id`) REFERENCES `symptoms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`medication_log_id`) REFERENCES `medication_logs`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "symptom_logs_intensity_range" CHECK("symptom_logs"."intensity" BETWEEN 1 AND 5)
);
--> statement-breakpoint
CREATE INDEX `symptom_logs_user_logged_at_idx` ON `symptom_logs` (`user_id`,`logged_at`);--> statement-breakpoint
CREATE INDEX `symptom_logs_symptom_id_idx` ON `symptom_logs` (`symptom_id`);--> statement-breakpoint
CREATE INDEX `symptom_logs_subject_id_idx` ON `symptom_logs` (`subject_id`);--> statement-breakpoint
CREATE TABLE `symptoms` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`subject_id` text,
	`name` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `symptoms_user_id_idx` ON `symptoms` (`user_id`);--> statement-breakpoint
CREATE INDEX `symptoms_user_name_idx` ON `symptoms` (`user_id`,`name`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`family_id` text,
	`name` text NOT NULL,
	`role` text DEFAULT 'member' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON UPDATE no action ON DELETE no action
);
