CREATE TABLE IF NOT EXISTS "award_certificates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
	"teacher_profile_id" uuid NOT NULL REFERENCES "teacher_profiles"("id") ON DELETE CASCADE,
	"student_id" uuid REFERENCES "students"("id") ON DELETE SET NULL,
	"student_name" text NOT NULL,
	"class_name" text NOT NULL,
	"teacher_name" text NOT NULL,
	"manager_name" text NOT NULL,
	"academic_year" text DEFAULT '2026/2027' NOT NULL,
	"reason" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
ALTER TABLE "teacher_profiles" ADD COLUMN IF NOT EXISTS "school_logo" text;--> statement-breakpoint
ALTER TABLE "teacher_profiles" ADD COLUMN IF NOT EXISTS "state_logo" text;--> statement-breakpoint
ALTER TABLE "teacher_profiles" ADD COLUMN IF NOT EXISTS "certificate_settings" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "award_certificates" ADD COLUMN IF NOT EXISTS "award_type" text DEFAULT 'excellence' NOT NULL;--> statement-breakpoint
ALTER TABLE "award_certificates" ADD COLUMN IF NOT EXISTS "gender" text DEFAULT 'male' NOT NULL;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "award_certificates_user_id_idx" ON "award_certificates" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "award_certificates_created_at_idx" ON "award_certificates" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "award_certificates_teacher_class_idx" ON "award_certificates" USING btree ("teacher_profile_id","class_name");
