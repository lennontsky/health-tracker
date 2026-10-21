ALTER TABLE `appointments` ADD `recurrence_rule` text;--> statement-breakpoint
ALTER TABLE `appointments` ADD `is_recurring` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `appointments` ADD `recurring_appointment_id` text;--> statement-breakpoint
CREATE INDEX `appointments_recurring_appointment_id_idx` ON `appointments` (`recurring_appointment_id`);