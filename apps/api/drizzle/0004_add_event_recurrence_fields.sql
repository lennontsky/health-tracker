ALTER TABLE `events` ADD `recurrence_rule` text;--> statement-breakpoint
ALTER TABLE `events` ADD `is_recurring` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `events` ADD `recurring_event_id` text;--> statement-breakpoint
CREATE INDEX `events_recurring_event_id_idx` ON `events` (`recurring_event_id`);