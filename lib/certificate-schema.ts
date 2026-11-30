import "server-only";

import { sql } from "drizzle-orm";
import { getDb } from "@/db";

// يضمن وجود أعمدة الشهادات حتى لو لم يُشغَّل `npm run db:migrate` بعد على قاعدة الإنتاج.
// جميع الأوامر آمنة للتكرار (IF NOT EXISTS) وتُنفَّذ مرة واحدة لكل نسخة من الخادم.
const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "award_certificates" ("id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL, "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE, "teacher_profile_id" uuid NOT NULL REFERENCES "teacher_profiles"("id") ON DELETE CASCADE, "student_id" uuid REFERENCES "students"("id") ON DELETE SET NULL, "student_name" text NOT NULL, "class_name" text NOT NULL, "teacher_name" text NOT NULL, "manager_name" text NOT NULL, "academic_year" text DEFAULT '2026/2027' NOT NULL, "reason" text DEFAULT '' NOT NULL, "created_at" timestamp with time zone DEFAULT now() NOT NULL, "updated_at" timestamp with time zone DEFAULT now() NOT NULL)`,
  `ALTER TABLE "teacher_profiles" ADD COLUMN IF NOT EXISTS "school_logo" text`,
  `ALTER TABLE "teacher_profiles" ADD COLUMN IF NOT EXISTS "state_logo" text`,
  `ALTER TABLE "teacher_profiles" ADD COLUMN IF NOT EXISTS "certificate_settings" jsonb DEFAULT '{}'::jsonb NOT NULL`,
  `ALTER TABLE "award_certificates" ADD COLUMN IF NOT EXISTS "award_type" text DEFAULT 'excellence' NOT NULL`,
  `ALTER TABLE "award_certificates" ADD COLUMN IF NOT EXISTS "gender" text DEFAULT 'male' NOT NULL`,
  `CREATE INDEX IF NOT EXISTS "award_certificates_user_id_idx" ON "award_certificates" USING btree ("user_id")`,
  `CREATE INDEX IF NOT EXISTS "award_certificates_teacher_class_idx" ON "award_certificates" USING btree ("teacher_profile_id","class_name")`,
];

let ready: Promise<void> | null = null;

export function ensureCertificateSchema() {
  ready ??= (async () => {
    const db = getDb();
    // فحص خفيف أولًا حتى لا تُطلب أقفال تعديل الجداول إلا عند الحاجة فعلًا.
    const rows = await db.execute(sql`
      select count(*)::int as found from information_schema.columns
      where table_schema = current_schema()
        and ((table_name = 'teacher_profiles' and column_name in ('state_logo', 'certificate_settings'))
          or (table_name = 'award_certificates' and column_name in ('award_type', 'gender')))
    `);
    const found = Number((rows as unknown as Array<{ found: number }>)[0]?.found ?? 0);
    if (found >= 4) return;
    for (const statement of STATEMENTS) await db.execute(sql.raw(statement));
  })().catch((error) => {
    ready = null;
    throw error;
  });
  return ready;
}
