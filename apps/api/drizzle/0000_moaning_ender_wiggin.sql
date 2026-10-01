CREATE TABLE `meals` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`category` text NOT NULL,
	`description` text NOT NULL,
	`photo_path` text,
	`eaten_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "meals_category_valid" CHECK("meals"."category" IN ('breakfast', 'lunch', 'dinner', 'snack'))
);
--> statement-breakpoint
CREATE INDEX `meals_user_eaten_at_idx` ON `meals` (`user_id`,`eaten_at`);--> statement-breakpoint
CREATE TABLE `medication_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`medication_id` text NOT NULL,
	`taken_at` text NOT NULL,
	`notes` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`medication_id`) REFERENCES `medications`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `medication_logs_user_taken_at_idx` ON `medication_logs` (`user_id`,`taken_at`);--> statement-breakpoint
CREATE INDEX `medication_logs_medication_id_idx` ON `medication_logs` (`medication_id`);--> statement-breakpoint
CREATE TABLE `medications` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`dosage` text NOT NULL,
	`scheduled_time` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `medications_user_id_idx` ON `medications` (`user_id`);--> statement-breakpoint
CREATE TABLE `mood_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`score` integer NOT NULL,
	`label` text,
	`tags` text DEFAULT '[]' NOT NULL,
	`notes` text,
	`logged_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "mood_logs_score_range" CHECK("mood_logs"."score" BETWEEN -5 AND 5)
);
--> statement-breakpoint
CREATE INDEX `mood_logs_user_logged_at_idx` ON `mood_logs` (`user_id`,`logged_at`);--> statement-breakpoint
CREATE TABLE `sleep_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`start_time` text NOT NULL,
	`end_time` text NOT NULL,
	`quality` integer NOT NULL,
	`notes` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "sleep_logs_quality_range" CHECK("sleep_logs"."quality" BETWEEN 1 AND 5),
	CONSTRAINT "sleep_logs_time_order" CHECK("sleep_logs"."end_time" > "sleep_logs"."start_time")
);
--> statement-breakpoint
CREATE INDEX `sleep_logs_user_start_time_idx` ON `sleep_logs` (`user_id`,`start_time`);--> statement-breakpoint
CREATE TABLE `symptom_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`symptom_id` text NOT NULL,
	`intensity` integer NOT NULL,
	`logged_at` text NOT NULL,
	`medication_log_id` text,
	`notes` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`symptom_id`) REFERENCES `symptoms`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`medication_log_id`) REFERENCES `medication_logs`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "symptom_logs_intensity_range" CHECK("symptom_logs"."intensity" BETWEEN 1 AND 5)
);
--> statement-breakpoint
CREATE INDEX `symptom_logs_user_logged_at_idx` ON `symptom_logs` (`user_id`,`logged_at`);--> statement-breakpoint
CREATE INDEX `symptom_logs_symptom_id_idx` ON `symptom_logs` (`symptom_id`);--> statement-breakpoint
CREATE TABLE `symptoms` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `symptoms_user_id_idx` ON `symptoms` (`user_id`);--> statement-breakpoint
CREATE INDEX `symptoms_user_name_idx` ON `symptoms` (`user_id`,`name`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`created_at` text NOT NULL
);
