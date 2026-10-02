CREATE TABLE `substance_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`amount` integer NOT NULL,
	`unit` text NOT NULL,
	`consumption_method` text,
	`effects` text DEFAULT '[]' NOT NULL,
	`logged_at` text NOT NULL,
	`notes` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `substance_logs_user_logged_at_idx` ON `substance_logs` (`user_id`,`logged_at`);