CREATE TABLE `events` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`family_id` text,
	`created_by_user_id` text,
	`subject_id` text,
	`tag_id` text,
	`title` text NOT NULL,
	`description` text,
	`location` text,
	`start_time` text NOT NULL,
	`end_time` text NOT NULL,
	`is_all_day` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tag_id`) REFERENCES `tags`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `events_user_start_time_idx` ON `events` (`user_id`,`start_time`);--> statement-breakpoint
CREATE INDEX `events_user_end_time_idx` ON `events` (`user_id`,`end_time`);--> statement-breakpoint
CREATE INDEX `events_subject_id_idx` ON `events` (`subject_id`);--> statement-breakpoint
CREATE INDEX `events_tag_id_idx` ON `events` (`tag_id`);--> statement-breakpoint
CREATE TABLE `tags` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`color` text NOT NULL,
	`is_system` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `tags_user_id_idx` ON `tags` (`user_id`);--> statement-breakpoint
CREATE INDEX `tags_user_name_idx` ON `tags` (`user_id`,`name`);--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_appointments` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`family_id` text,
	`created_by_user_id` text,
	`subject_id` text,
	`tag_id` text,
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
	FOREIGN KEY (`tag_id`) REFERENCES `tags`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "appointments_status_valid" CHECK("__new_appointments"."status" IN ('scheduled', 'completed', 'cancelled', 'draft'))
);
--> statement-breakpoint
INSERT INTO `__new_appointments`("id", "user_id", "family_id", "created_by_user_id", "subject_id", "tag_id", "specialty", "professional_name", "appointment_at", "status", "pre_notes", "post_notes", "return_date", "created_at") SELECT "id", "user_id", "family_id", "created_by_user_id", "subject_id", NULL, "specialty", "professional_name", "appointment_at", "status", "pre_notes", "post_notes", "return_date", "created_at" FROM `appointments`;--> statement-breakpoint
DROP TABLE `appointments`;--> statement-breakpoint
ALTER TABLE `__new_appointments` RENAME TO `appointments`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `appointments_user_appointment_at_idx` ON `appointments` (`user_id`,`appointment_at`);--> statement-breakpoint
CREATE INDEX `appointments_subject_id_idx` ON `appointments` (`subject_id`);--> statement-breakpoint
CREATE INDEX `appointments_tag_id_idx` ON `appointments` (`tag_id`);