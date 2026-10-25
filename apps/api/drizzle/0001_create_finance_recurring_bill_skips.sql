CREATE TABLE IF NOT EXISTS "finance_recurring_bill_skips" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"recurring_bill_id" uuid NOT NULL,
	"month_year" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "finance_recurring_bill_skips" ADD CONSTRAINT "finance_recurring_bill_skips_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "finance_recurring_bill_skips" ADD CONSTRAINT "finance_recurring_bill_skips_recurring_bill_id_finance_recurring_bills_id_fk" FOREIGN KEY ("recurring_bill_id") REFERENCES "public"."finance_recurring_bills"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "finance_recurring_bill_skips_user_id_idx" ON "finance_recurring_bill_skips" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "finance_recurring_bill_skips_bill_month_idx" ON "finance_recurring_bill_skips" USING btree ("recurring_bill_id","month_year");