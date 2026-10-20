ALTER TABLE `finance_debts` ADD `type` text DEFAULT 'installments' NOT NULL;--> statement-breakpoint
ALTER TABLE `finance_debts` ADD `total_amount` integer;--> statement-breakpoint
ALTER TABLE `finance_debts` ADD `paid_amount` integer DEFAULT 0 NOT NULL;