CREATE TABLE `activities` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`title` text NOT NULL,
	`category` text NOT NULL,
	`impact` text NOT NULL,
	`logged_at` text NOT NULL,
	`duration_minutes` integer,
	`notes` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "activities_category_valid" CHECK("activities"."category" IN ('social', 'work', 'exercise', 'hobby', 'other')),
	CONSTRAINT "activities_impact_valid" CHECK("activities"."impact" IN ('positive', 'neutral', 'negative'))
);
--> statement-breakpoint
CREATE INDEX `activities_user_logged_at_idx` ON `activities` (`user_id`,`logged_at`);