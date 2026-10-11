ALTER TABLE `lists` ADD `subject_id` text;--> statement-breakpoint
CREATE INDEX `lists_subject_id_idx` ON `lists` (`subject_id`);