import { and, asc, eq } from "drizzle-orm";
import { Check } from "lucide-react";
import Link from "next/link";
import { SetupScopeSwitch } from "@/components/setup/setup-scope-switch";
import { SetupClasses, SetupLink, SetupProfile, SetupReview, SetupStudents, SetupSubjects } from "@/components/setup/setup-sections";
import { getDb } from "@/db";
import { classes, students, subjects, teacherProfiles, teachingAssignments } from "@/db/schema";
import type { User } from "@/db/schema";
import { compareClasses } from "@/lib/certificate-tabs";
import { parseSetupStep, SETUP_STEPS } from "@/lib/setup-steps";

export type SetupQuery = { teacherId?: string; step?: string; class?: string };

/** معالج إعداد الدفتر: بياناتي ← المواد ← الصفوف ← الربط ← الطلاب ← المراجعة. */
export async function SetupWorkspace({ user, query }: { user: User; query: SetupQuery }) {
  const db = getDb();
  const teacherRows = await db.select().from(teacherProfiles).where(eq(teacherProfiles.userId, user.id)).orderBy(asc(teacherProfiles.createdAt));
  const profile = teacherRows.find((item) => item.id === query.teacherId) ?? teacherRows[0];
  if (!profile) return <div className="empty-state">لا يوجد معلم في هذا الحساب.</div>;

  const [subjectRows, classRowsRaw, assignmentRows, studentRows] = await Promise.all([
    db.select().from(subjects).where(and(eq(subjects.userId, user.id), eq(subjects.teacherProfileId, profile.id))).orderBy(asc(subjects.name)),
    db.select().from(classes).where(and(eq(classes.userId, user.id), eq(classes.teacherProfileId, profile.id))),
    db.select({ id: teachingAssignments.id, classId: teachingAssignments.classId, subjectId: teachingAssignments.subjectId }).from(teachingAssignments).where(and(eq(teachingAssignments.userId, user.id), eq(teachingAssignments.teacherProfileId, profile.id))),
    db.select().from(students).where(and(eq(students.userId, user.id), eq(students.teacherProfileId, profile.id), eq(students.active, true))).orderBy(asc(students.position)),
  ]);
  const classRows = [...classRowsRaw].sort((a, b) => compareClasses(a.name, b.name));

  const step = parseSetupStep(query.step);
  const base = `/setup?teacherId=${profile.id}`;
  const counts: Record<string, number | null> = {
    profile: profile.schoolName && profile.schoolNationalId ? 1 : 0,
    subjects: subjectRows.length,
    classes: classRows.length,
    link: assignmentRows.length,
    students: studentRows.length,
    review: null,
  };
  const hints: Record<string, string> = {
    profile: profile.schoolName ? "بيانات المدرسة" : "أكمل بيانات المدرسة",
    subjects: `${subjectRows.length} مادة`,
    classes: `${classRows.length} صف`,
    link: `${assignmentRows.length} ربط`,
    students: `${studentRows.length} طالب`,
    review: "جاهزية الدفتر",
  };
  const ctx = { user, profile, teacherRows, subjectRows, classRows, assignmentRows, studentRows, base };

  return (
    <>
      <header className="page-header">
        <div>
          <h1>بياناتي وصفوفي</h1>
          <p>جهّز دفتر العلامات في ست خطوات سريعة. كل خطوة تُحفظ دفعة واحدة، ويمكنك الرجوع إليها في أي وقت.</p>
        </div>
        <SetupScopeSwitch active="teacher" teacherId={profile.id} />
      </header>

      <nav className="cert-tabbar steps-6" aria-label="خطوات إعداد الدفتر">
        {SETUP_STEPS.map((item, index) => {
          const done = (counts[item.value] ?? 0) > 0;
          return (
            <Link key={item.value} href={`${base}&step=${item.value}`} className={`cert-tab${step === item.value ? " active" : ""}${done ? " done" : ""}`} aria-current={step === item.value ? "page" : undefined}>
              <span className="cert-tab-number">{done && step !== item.value ? <Check size={16} /> : index + 1}</span>
              <span className="cert-tab-text"><b>{item.label}</b><small>{hints[item.value]}</small></span>
            </Link>
          );
        })}
      </nav>

      {step === "profile" ? <SetupProfile {...ctx} /> : null}
      {step === "subjects" ? <SetupSubjects {...ctx} /> : null}
      {step === "classes" ? <SetupClasses {...ctx} /> : null}
      {step === "link" ? <SetupLink {...ctx} /> : null}
      {step === "students" ? <SetupStudents {...ctx} activeClassId={query.class} /> : null}
      {step === "review" ? <SetupReview {...ctx} /> : null}
    </>
  );
}
