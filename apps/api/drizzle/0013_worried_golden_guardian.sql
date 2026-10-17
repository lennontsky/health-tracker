PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_medications` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`subject_id` text,
	`name` text NOT NULL,
	`dosage` text NOT NULL,
	`scheduled_time` text DEFAULT '' NOT NULL,
	`doses_per_day` integer DEFAULT 1 NOT NULL,
	`is_as_needed` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_medications`("id", "user_id", "subject_id", "name", "dosage", "scheduled_time", "doses_per_day", "is_as_needed", "created_at") SELECT "id", "user_id", "subject_id", "name", "dosage", "scheduled_time", "doses_per_day", 0, "created_at" FROM `medications`;--> statement-breakpoint
DROP TABLE `medications`;--> statement-breakpoint
ALTER TABLE `__new_medications` RENAME TO `medications`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `medications_user_id_idx` ON `medications` (`user_id`);