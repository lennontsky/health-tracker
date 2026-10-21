ALTER TABLE `lists` ADD `is_archived` integer DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX `lists_user_is_archived_idx` ON `lists` (`user_id`,`is_archived`);