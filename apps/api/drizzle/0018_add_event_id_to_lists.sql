ALTER TABLE `lists` ADD `event_id` text REFERENCES events(id) ON DELETE set null;--> statement-breakpoint
CREATE INDEX `lists_event_id_idx` ON `lists` (`event_id`);