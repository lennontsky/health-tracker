CREATE TABLE `habit_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`habit_id` text NOT NULL,
	`user_id` text NOT NULL,
	`subject_id` text,
	`completed_date` text NOT NULL,
	`count` integer DEFAULT 1 NOT NULL,
	`notes` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`habit_id`) REFERENCES `habits`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `habit_logs_user_id_idx` ON `habit_logs` (`user_id`);--> statement-breakpoint
CREATE INDEX `habit_logs_habit_id_idx` ON `habit_logs` (`habit_id`);--> statement-breakpoint
CREATE INDEX `habit_logs_habit_date_idx` ON `habit_logs` (`habit_id`,`completed_date`);--> statement-breakpoint
CREATE INDEX `habit_logs_user_date_idx` ON `habit_logs` (`user_id`,`completed_date`);--> statement-breakpoint
CREATE TABLE `habits` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`subject_id` text,
	`name` text NOT NULL,
	`description` text,
	`frequency` text DEFAULT 'daily' NOT NULL,
	`target_days_per_week` integer,
	`custom_days` text,
	`target_count` integer DEFAULT 1 NOT NULL,
	`unit` text,
	`ritual` text DEFAULT 'anytime' NOT NULL,
	`icon` text,
	`color` text,
	`is_archived` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `habits_user_id_idx` ON `habits` (`user_id`);--> statement-breakpoint
CREATE INDEX `habits_subject_id_idx` ON `habits` (`subject_id`);--> statement-breakpoint
CREATE INDEX `habits_user_ritual_idx` ON `habits` (`user_id`,`ritual`);