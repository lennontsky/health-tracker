CREATE TABLE `event_reactions` (
	`id` text PRIMARY KEY NOT NULL,
	`event_id` text NOT NULL,
	`user_id` text NOT NULL,
	`emoji` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `event_reactions_event_id_idx` ON `event_reactions` (`event_id`);--> statement-breakpoint
CREATE INDEX `event_reactions_user_id_idx` ON `event_reactions` (`user_id`);--> statement-breakpoint
CREATE INDEX `event_reactions_unique_idx` ON `event_reactions` (`event_id`,`user_id`,`emoji`);
