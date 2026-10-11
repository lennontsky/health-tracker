CREATE TABLE `integrations` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`provider` text NOT NULL,
	`enabled` integer DEFAULT false NOT NULL,
	`config` text DEFAULT '{}' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `integrations_user_id_provider_idx` ON `integrations` (`user_id`,`provider`);--> statement-breakpoint
ALTER TABLE `mood_logs` ADD `sent_to_psychologist` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `mood_logs` ADD `humantrack_synced_at` text;--> statement-breakpoint
ALTER TABLE `mood_logs` ADD `psychologist_note` text;