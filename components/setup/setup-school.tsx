import { asc, eq } from "drizzle-orm";
import { BookOpenCheck } from "lucide-react";
import Link from "next/link";
import { SchoolImportCard } from "@/components/setup/school-import-card";
import { SchoolSubjectsMatrix } from "@/components/setup/school-subjects-matrix";
import { SetupScopeSwitch } from "@/components/setup/setup-scope-switch";
import { getDb } from "@/db";
import { classes, subjects, teacherProfiles, teachingAssignments } from "@/db/schema";
import type { User } from "@/db/schema";
import { compareClasses } from "@/lib/certificate-tabs";
import { COMMON_SUBJECTS } from "@/lib/setup-helpers";

/** إعداد المدرسة كاملة: استيراد من إكسل، ثم اختيار مواد كل معلم لكل صف في جدول واحد. */
export async function SetupSchool({ user }: { user: User }) {
  const db = getDb();
  const [profiles, classRows, subjectRows, assignmentRows] = await Promise.all([
    db.select().from(teacherProfiles).where(eq(teacherProfiles.userId, user.id)).orderBy(asc(teacherProfiles.createdAt)),
    db.select().from(classes).where(eq(classes.userId, user.id)),
    db.select().from(subjects).where(eq(subjects.userId, user.id)),
    db.select().from(teachingAssignments).where(eq(teachingAssignments.userId, user.id)),
  ]);

  const teachers = profiles
    .map((profile) => ({
      id: profile.id,
      name: profile.name,
      classes: classRows.filter((item) => item.teacherProfileId === profile.id).sort((a, b) => compareClasses(a.name, b.name)).map((item) => ({ id: item.id, name: item.name, stage: item.stage })),
    }))
    .filter((teacher) => teacher.classes.length);

  const subjectName = new Map(subjectRows.map((row) => [row.id, row.name]));
  const frequency = new Map<string, number>();
  subjectRows.forEach((row) => frequency.set(row.name, (frequency.get(row.name) ?? 0) + 1));
  const existingNames = [...frequency.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name);
  const initialColumns = existingNames.length ? existingNames : COMMON_SUBJECTS.slice(0, 6);
  const links = assignmentRows.flatMap((row) => {
    const name = subjectName.get(row.subjectId);
    return name ? [`${row.classId}|${name}`] : [];
  });
  const linkedTeachers = new Set(assignmentRows.map((row) => row.teacherProfileId)).size;

  return (
    <>
      <header className="page-header">
        <div>
          <h1>إعداد المدرسة كاملة</h1>
          <p>استورد صفوف المدرسة وطلابها ومعلميها من ملف إكسل واحد، ثم اختر مواد كل معلم لكل صف في جدول واحد، وبعدها اطبع دفاتر العلامات لكل المعلمين دفعة واحدة.</p>
        </div>
        <SetupScopeSwitch active="school" />
      </header>

      <div className="stack">
        <SchoolImportCard />

        <section className="card">
          <div className="card-title">
            <div>
              <h2>مواد كل معلم</h2>
              <span className="cert-hint">{teachers.length ? `${teachers.length} معلم لديهم صفوف، ${linkedTeachers} منهم مربوطة موادهم.` : "لا توجد صفوف بعد. استورد الملف أولًا."}</span>
            </div>
          </div>
          {teachers.length ? (
            <SchoolSubjectsMatrix key={links.slice().sort().join("|")} teachers={teachers} initialColumns={initialColumns} links={links} />
          ) : (
            <div className="empty-state">لا يوجد معلمون بصفوف. حمّل النموذج من الأعلى، املأه، وارفعه.</div>
          )}
        </section>

        <section className="card print-control-card">
          <div className="card-title">
            <div>
              <h2>طباعة دفاتر العلامات</h2>
              <span className="cert-hint">يُقسَّم كل دفتر تلقائيًا حسب مرحلة الصف: من الأول إلى الرابع (الأساسية)، ومن الخامس فما فوق.</span>
            </div>
            <BookOpenCheck color="var(--green)" />
          </div>
          <div className="print-actions">
            <Link className="btn btn-primary" href="/gradebooks"><BookOpenCheck size={18} />الانتقال لطباعة الدفاتر</Link>
          </div>
        </section>
      </div>
    </>
  );
}
