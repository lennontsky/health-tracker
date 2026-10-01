CREATE TABLE `appointments` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`specialty` text NOT NULL,
	`professional_name` text NOT NULL,
	`appointment_at` text NOT NULL,
	`status` text DEFAULT 'scheduled' NOT NULL,
	`pre_notes` text,
	`post_notes` text,
	`return_date` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "appointments_status_valid" CHECK("appointments"."status" IN ('scheduled', 'completed', 'cancelled'))
);
--> statement-breakpoint
CREATE INDEX `appointments_user_appointment_at_idx` ON `appointments` (`user_id`,`appointment_at`);