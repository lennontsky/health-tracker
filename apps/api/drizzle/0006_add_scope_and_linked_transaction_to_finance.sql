ALTER TABLE "finance_categories" ADD COLUMN "scope" text DEFAULT 'personal' NOT NULL;--> statement-breakpoint
ALTER TABLE "finance_transactions" ADD COLUMN "scope" text DEFAULT 'personal' NOT NULL;--> statement-breakpoint
ALTER TABLE "finance_transactions" ADD COLUMN "linked_transaction_id" uuid;