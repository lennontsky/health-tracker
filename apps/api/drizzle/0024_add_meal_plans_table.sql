CREATE TABLE `meal_plans` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`family_id` text,
	`date` text NOT NULL,
	`slot` text NOT NULL,
	`title` text NOT NULL,
	`recipe_id` text,
	`meal_id` text,
	`notes` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`family_id`) REFERENCES `families`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`recipe_id`) REFERENCES `recipes`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`meal_id`) REFERENCES `meals`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "meal_plans_slot_valid" CHECK("meal_plans"."slot" IN ('breakfast', 'lunch', 'snack', 'dinner'))
);
--> statement-breakpoint
CREATE INDEX `meal_plans_family_date_idx` ON `meal_plans` (`family_id`,`date`);--> statement-breakpoint
CREATE INDEX `meal_plans_user_date_idx` ON `meal_plans` (`user_id`,`date`);--> statement-breakpoint
CREATE INDEX `meal_plans_meal_id_idx` ON `meal_plans` (`meal_id`);--> statement-breakpoint
CREATE INDEX `meal_plans_recipe_id_idx` ON `meal_plans` (`recipe_id`);