import { and, asc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { classes, students, teacherProfiles } from "@/db/schema";
import { nameKey, type SchoolPlan } from "./school-import";
import { MAX_STUDENTS_PER_CLASS, stageForClassName } from "./setup-helpers";

function chunks<T>(items: T[], size: number) {
  const result: T[][] = [];
  for (let start = 0; start < items.length; start += size) result.push(items.slice(start, start + size));
  return result;
}

/** ملخص المعاينة: أي المعلمين جدد وأيهم موجود، دون كتابة أي شيء. */
export async function describeSchoolPlan(userId: string, plan: SchoolPlan) {
  const profiles = await getDb().select({ name: teacherProfiles.name }).from(teacherProfiles).where(eq(teacherProfiles.userId, userId));
  const known = new Set(profiles.map((profile) => nameKey(profile.name)));
  return {
    teachers: plan.teachers.map((teacher) => ({ name: teacher.name, classes: teacher.classes, isNew: !known.has(nameKey(teacher.name)) })),
    classes: plan.classes.map((item) => ({ name: item.name, stage: item.stage, count: item.students.length })),
    totals: {
      teachers: plan.teachers.length,
      newTeachers: plan.teachers.filter((teacher) => !known.has(nameKey(teacher.name))).length,
      classes: plan.classes.length,
      students: plan.classes.reduce((sum, item) => sum + item.students.length, 0),
    },
  };
}

/**
 * يحفظ خطة المدرسة في معاملة واحدة: ملف معلم لكل اسم، وصفوفه، وطلاب كل صف (نسخة لكل معلم يدرّس الصف).
 * إضافة فقط: لا يحذف ولا يستبدل شيئًا موجودًا.
 */
export async function commitSchoolPlan(userId: string, plan: SchoolPlan) {
  const db = getDb();
  const classPlan = new Map(plan.classes.map((item) => [nameKey(item.name), item]));

  return db.transaction(async (tx) => {
    const profiles = await tx.select().from(teacherProfiles).where(eq(teacherProfiles.userId, userId)).orderBy(asc(teacherProfiles.createdAt));
    const base = profiles[0];
    const byKey = new Map(profiles.map((profile) => [nameKey(profile.name), profile]));

    const missing = plan.teachers.filter((teacher) => !byKey.has(nameKey(teacher.name)));
    if (missing.length) {
      const created = await tx
        .insert(teacherProfiles)
        .values(missing.map((teacher) => ({ userId, name: teacher.name, schoolName: base?.schoolName ?? "", schoolNationalId: base?.schoolNationalId ?? "", directorate: base?.directorate ?? "يطا", academicYear: base?.academicYear ?? "2026/2027" })))
        .returning();
      created.forEach((profile) => byKey.set(nameKey(profile.name), profile));
    }

    const pairs = plan.teachers.flatMap((teacher) => {
      const profile = byKey.get(nameKey(teacher.name))!;
      return teacher.classes.map((className) => ({ profileId: profile.id, profileName: profile.name, className, key: `${profile.id}|${nameKey(className)}` }));
    });
    const profileIds = [...new Set(pairs.map((pair) => pair.profileId))];

    const loadClasses = () => tx.select({ id: classes.id, name: classes.name, profileId: classes.teacherProfileId }).from(classes).where(and(eq(classes.userId, userId), inArray(classes.teacherProfileId, profileIds)));
    const before = new Set((await loadClasses()).map((row) => `${row.profileId}|${nameKey(row.name)}`));
    const toCreate = pairs.filter((pair) => !before.has(pair.key));
    for (const part of chunks(toCreate, 500)) {
      await tx.insert(classes).values(part.map((pair) => ({ userId, teacherProfileId: pair.profileId, name: pair.className, stage: stageForClassName(pair.className) }))).onConflictDoNothing();
    }
    const classIdByKey = new Map((await loadClasses()).map((row) => [`${row.profileId}|${nameKey(row.name)}`, row.id]));

    const classIds = [...new Set(pairs.map((pair) => classIdByKey.get(pair.key)).filter((id): id is string => Boolean(id)))];
    const existingStudents = classIds.length
      ? await tx.select({ id: students.id, classId: students.classId, name: students.name, active: students.active, position: students.position }).from(students).where(and(eq(students.userId, userId), inArray(students.classId, classIds)))
      : [];
    const byClass = new Map<string, typeof existingStudents>();
    existingStudents.forEach((row) => byClass.set(row.classId, [...(byClass.get(row.classId) ?? []), row]));

    const inserts: (typeof students.$inferInsert)[] = [];
    const revive: string[] = [];
    for (const pair of pairs) {
      const classId = classIdByKey.get(pair.key);
      const names = classPlan.get(nameKey(pair.className))?.students ?? [];
      if (!classId || !names.length) continue;
      const current = byClass.get(classId) ?? [];
      const byName = new Map(current.map((row) => [nameKey(row.name), row]));
      const fresh = names.filter((name) => !byName.has(nameKey(name)));
      const reactivate = names.map((name) => byName.get(nameKey(name))).filter((row): row is NonNullable<typeof row> => Boolean(row && !row.active));
      if (current.filter((row) => row.active).length + fresh.length + reactivate.length > MAX_STUDENTS_PER_CLASS) {
        throw new Error(`الصف ${pair.className} عند المعلم ${pair.profileName} سيتجاوز ${MAX_STUDENTS_PER_CLASS} طالبًا.`);
      }
      let position = current.reduce((top, row) => Math.max(top, row.position), 0);
      fresh.forEach((name) => inserts.push({ userId, teacherProfileId: pair.profileId, classId, name, position: ++position, active: true }));
      reactivate.forEach((row) => revive.push(row.id));
    }
    for (const part of chunks(inserts, 500)) await tx.insert(students).values(part).onConflictDoNothing();
    for (const part of chunks(revive, 500)) await tx.update(students).set({ active: true, updatedAt: new Date() }).where(inArray(students.id, part));

    return { teachersCreated: missing.length, teachersExisting: plan.teachers.length - missing.length, classesCreated: toCreate.length, studentsAdded: inserts.length + revive.length };
  });
}
