CREATE TABLE IF NOT EXISTS "plant_logs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"plant_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"family_id" uuid,
	"created_by_user_id" uuid,
	"event_type" text NOT NULL,
	"plant_phase" text NOT NULL,
	"logged_at" text NOT NULL,
	"water_volume_ml" integer,
	"nutrient_name" text,
	"nutrient_dosage" text,
	"pruning_action" text,
	"height_cm" double precision,
	"photo_url" text,
	"notes" text,
	"created_at" text NOT NULL,
	CONSTRAINT "plant_logs_event_type_valid" CHECK ("plant_logs"."event_type" IN ('watering', 'nutrient', 'led_on', 'led_off', 'pruning', 'photo_update')),
	CONSTRAINT "plant_logs_plant_phase_valid" CHECK ("plant_logs"."plant_phase" IN ('germination', 'seedling', 'vegetative', 'flowering', 'harvested', 'archived'))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "plants" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"family_id" uuid,
	"created_by_user_id" uuid,
	"name" text NOT NULL,
	"species" text,
	"environment" text DEFAULT 'indoor' NOT NULL,
	"started_at" text NOT NULL,
	"cover_photo_url" text,
	"phase" text DEFAULT 'germination' NOT NULL,
	"phase_started_at" text NOT NULL,
	"photoperiod" text DEFAULT '18/6' NOT NULL,
	"custom_photoperiod" text,
	"led_on_time" text,
	"led_off_time" text,
	"notes" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "plants_environment_valid" CHECK ("plants"."environment" IN ('indoor', 'outdoor')),
	CONSTRAINT "plants_phase_valid" CHECK ("plants"."phase" IN ('germination', 'seedling', 'vegetative', 'flowering', 'harvested', 'archived')),
	CONSTRAINT "plants_photoperiod_valid" CHECK ("plants"."photoperiod" IN ('18/6', '12/12', '20/4', '24/0', 'natural', 'custom'))
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "plant_logs" ADD CONSTRAINT "plant_logs_plant_id_plants_id_fk" FOREIGN KEY ("plant_id") REFERENCES "public"."plants"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "plant_logs" ADD CONSTRAINT "plant_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "plant_logs" ADD CONSTRAINT "plant_logs_family_id_families_id_fk" FOREIGN KEY ("family_id") REFERENCES "public"."families"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "plant_logs" ADD CONSTRAINT "plant_logs_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "plants" ADD CONSTRAINT "plants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "plants" ADD CONSTRAINT "plants_family_id_families_id_fk" FOREIGN KEY ("family_id") REFERENCES "public"."families"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "plants" ADD CONSTRAINT "plants_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "plant_logs_plant_id_logged_at_idx" ON "plant_logs" USING btree ("plant_id","logged_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "plant_logs_user_id_idx" ON "plant_logs" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "plant_logs_family_id_idx" ON "plant_logs" USING btree ("family_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "plant_logs_event_type_idx" ON "plant_logs" USING btree ("event_type");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "plants_user_id_idx" ON "plants" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "plants_family_id_idx" ON "plants" USING btree ("family_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "plants_phase_idx" ON "plants" USING btree ("phase");