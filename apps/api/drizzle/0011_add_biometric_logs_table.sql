CREATE TABLE `biometric_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`family_id` text,
	`created_by_user_id` text,
	`subject_id` text,
	`weight` real,
	`height` real,
	`logged_at` text NOT NULL,
	`notes` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `biometric_logs_user_logged_at_idx` ON `biometric_logs` (`user_id`,`logged_at`);--> statement-breakpoint
CREATE INDEX `biometric_logs_subject_id_idx` ON `biometric_logs` (`subject_id`);