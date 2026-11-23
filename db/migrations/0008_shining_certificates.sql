ALTER TABLE "teacher_profiles" ADD COLUMN "school_logo" text;--> statement-breakpoint
CREATE TABLE "award_certificates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"teacher_profile_id" uuid NOT NULL,
	"student_id" uuid,
	"student_name" text NOT NULL,
	"class_name" text NOT NULL,
	"teacher_name" text NOT NULL,
	"manager_name" text NOT NULL,
	"academic_year" text DEFAULT '2026/2027' NOT NULL,
	"reason" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "award_certificates_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
	CONSTRAINT "award_certificates_teacher_profile_id_fkey" FOREIGN KEY ("teacher_profile_id") REFERENCES "teacher_profiles"("id") ON DELETE CASCADE,
	CONSTRAINT "award_certificates_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE SET NULL
);--> statement-breakpoint
CREATE INDEX "award_certificates_user_id_idx" ON "award_certificates" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "award_certificates_created_at_idx" ON "award_certificates" USING btree ("created_at");--> statement-breakpoint
