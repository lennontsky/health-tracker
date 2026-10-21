CREATE TABLE `cycle_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`subject_id` text,
	`date` text NOT NULL,
	`flow` text NOT NULL,
	`cramps` text DEFAULT 'none',
	`mood` text,
	`symptoms` text,
	`notes` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `cycle_logs_user_id_idx` ON `cycle_logs` (`user_id`);--> statement-breakpoint
CREATE INDEX `cycle_logs_subject_id_idx` ON `cycle_logs` (`subject_id`);--> statement-breakpoint
CREATE INDEX `cycle_logs_user_date_idx` ON `cycle_logs` (`user_id`,`date`);--> statement-breakpoint
CREATE INDEX `cycle_logs_user_subject_date_idx` ON `cycle_logs` (`user_id`,`subject_id`,`date`);
