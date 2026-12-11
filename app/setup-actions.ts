"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { classes, students, subjects, teacherProfiles, teachingAssignments } from "@/db/schema";
import type { ActionState } from "@/lib/action-state";
import { writeAuditLog } from "@/lib/audit";
import { requireTeacher } from "@/lib/auth";
import { MAX_CLASSES_PER_SAVE, MAX_STUDENTS_PER_CLASS, MAX_SUBJECTS_PER_SAVE, parseRosterPaste, splitList, stageForClassName } from "@/lib/setup-helpers";

/** إجراءات جماعية لمعالج إعداد الدفتر: كل خطوة تُحفظ بإرسال واحد بدل عشرات الإرسالات. */

const UUID = z.string().uuid();

function field(formData: FormData, key: string, max = 20_000) {
  const value = formData.get(key);
  return typeof value === "string" ? value.slice(0, max) : "";
}

async function ownedTeacher(formData: FormData) {
  const user = await requireTeacher();
  const teacherId = UUID.safeParse(field(formData, "teacherId", 64));
  if (!teacherId.success) throw new Error("المعلم غير محدد. حدّث الصفحة وحاول مرة أخرى.");
  const [teacher] = await getDb()
    .select({ id: teacherProfiles.id })
    .from(teacherProfiles)
    .where(and(eq(teacherProfiles.id, teacherId.data), eq(teacherProfiles.userId, user.id)))
    .limit(1);
  if (!teacher) throw new Error("المعلم غير موجود في حسابك.");
  return { user, teacherId: teacherId.data };
}

function refresh() {
  for (const path of ["/setup", "/gradebooks", "/attendance", "/dashboard"]) revalidatePath(path);
}

function failure(error: unknown): ActionState {
  // إعادة التوجيه (مثل انتهاء الجلسة) يجب أن تصل إلى Next.js ولا تُعرض كرسالة خطأ.
  const digest = (error as { digest?: unknown } | null)?.digest;
  if (typeof digest === "string" && digest.startsWith("NEXT_")) throw error;
  return { ok: false, message: error instanceof Error ? error.message : "تعذر حفظ التغييرات. حاول مرة أخرى." };
}

/** يوحّد كتابة اسم الصف عند المطابقة (أ/ا، ى/ي، المسافات). */
function classKey(name: string) {
  return name.replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();
}

export async function addSubjectsBulkAction(_: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { user, teacherId } = await ownedTeacher(formData);
    const names = splitList(field(formData, "names"));
    if (!names.length) return { ok: false, message: "اكتب مادة واحدة على الأقل، أو اخترها من الأزرار." };
    if (names.length > MAX_SUBJECTS_PER_SAVE) return { ok: false, message: `الحد الأعلى ${MAX_SUBJECTS_PER_SAVE} مادة في المرة الواحدة.` };

    const db = getDb();
    const existing = new Set((await db.select({ name: subjects.name }).from(subjects).where(and(eq(subjects.userId, user.id), eq(subjects.teacherProfileId, teacherId)))).map((row) => row.name));
    const fresh = names.filter((name) => !existing.has(name));
    if (fresh.length) await db.insert(subjects).values(fresh.map((name) => ({ userId: user.id, teacherProfileId: teacherId, name }))).onConflictDoNothing();

    await writeAuditLog(user, "subjects_added_bulk", "إضافة مواد دفعة واحدة", { count: fresh.length });
    refresh();
    const skipped = names.length - fresh.length;
    return { ok: true, message: fresh.length ? `تمت إضافة ${fresh.length} مادة${skipped ? ` (${skipped} موجودة مسبقًا)` : ""}.` : "كل هذه المواد موجودة مسبقًا." };
  } catch (error) {
    return failure(error);
  }
}

export async function addClassesBulkAction(_: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { user, teacherId } = await ownedTeacher(formData);
    const names = splitList(field(formData, "names"), 1, 60);
    if (!names.length) return { ok: false, message: "اختر صفًا واحدًا على الأقل، أو اكتب أسماء الصفوف." };
    if (names.length > MAX_CLASSES_PER_SAVE) return { ok: false, message: `الحد الأعلى ${MAX_CLASSES_PER_SAVE} صفًا في المرة الواحدة.` };
    const stageMode = field(formData, "stage", 10);

    const db = getDb();
    const existing = new Set((await db.select({ name: classes.name }).from(classes).where(and(eq(classes.userId, user.id), eq(classes.teacherProfileId, teacherId)))).map((row) => classKey(row.name)));
    const fresh = names.filter((name) => !existing.has(classKey(name)));
    if (fresh.length) {
      await db
        .insert(classes)
        .values(fresh.map((name) => ({ userId: user.id, teacherProfileId: teacherId, name, stage: stageMode === "basic" || stageMode === "upper" ? stageMode : stageForClassName(name) })))
        .onConflictDoNothing();
    }
    await writeAuditLog(user, "classes_added_bulk", "إضافة صفوف دفعة واحدة", { count: fresh.length });
    refresh();
    const skipped = names.length - fresh.length;
    return { ok: true, message: fresh.length ? `تمت إضافة ${fresh.length} صف${skipped ? ` (${skipped} موجودة مسبقًا)` : ""}.` : "كل هذه الصفوف موجودة مسبقًا." };
  } catch (error) {
    return failure(error);
  }
}

/** يحفظ مصفوفة الربط كاملة: المحدد يُضاف، وما أُلغي تحديده يُلغى ربطه (دفاتر العلامات المحفوظة لا تُحذف). */
export async function saveAssignmentsMatrixAction(_: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { user, teacherId } = await ownedTeacher(formData);
    const db = getDb();
    const [classRows, subjectRows, existing] = await Promise.all([
      db.select({ id: classes.id }).from(classes).where(and(eq(classes.userId, user.id), eq(classes.teacherProfileId, teacherId))),
      db.select({ id: subjects.id }).from(subjects).where(and(eq(subjects.userId, user.id), eq(subjects.teacherProfileId, teacherId))),
      db.select({ id: teachingAssignments.id, classId: teachingAssignments.classId, subjectId: teachingAssignments.subjectId }).from(teachingAssignments).where(and(eq(teachingAssignments.userId, user.id), eq(teachingAssignments.teacherProfileId, teacherId))),
    ]);
    const classIds = new Set(classRows.map((row) => row.id));
    const subjectIds = new Set(subjectRows.map((row) => row.id));

    const wanted = new Map<string, { classId: string; subjectId: string }>();
    for (const value of formData.getAll("pair")) {
      if (typeof value !== "string") continue;
      const [classId, subjectId] = value.split(":");
      if (classIds.has(classId) && subjectIds.has(subjectId)) wanted.set(`${classId}:${subjectId}`, { classId, subjectId });
    }
    const have = new Map(existing.map((row) => [`${row.classId}:${row.subjectId}`, row.id]));
    const toAdd = [...wanted.entries()].filter(([key]) => !have.has(key)).map(([, pair]) => pair);
    const toRemove = [...have.entries()].filter(([key]) => !wanted.has(key)).map(([, id]) => id);
    if (!toAdd.length && !toRemove.length) return { ok: true, message: "لا توجد تغييرات للحفظ." };

    await db.transaction(async (tx) => {
      if (toRemove.length) await tx.delete(teachingAssignments).where(and(eq(teachingAssignments.teacherProfileId, teacherId), inArray(teachingAssignments.id, toRemove)));
      if (toAdd.length) await tx.insert(teachingAssignments).values(toAdd.map((pair) => ({ userId: user.id, teacherProfileId: teacherId, ...pair }))).onConflictDoNothing();
    });
    await writeAuditLog(user, "assignments_matrix_saved", "حفظ ربط المواد بالصفوف", { added: toAdd.length, removed: toRemove.length });
    refresh();
    return { ok: true, message: `تم الحفظ: أُضيف ${toAdd.length} ربط${toRemove.length ? ` وأُلغي ${toRemove.length}` : ""}.` };
  } catch (error) {
    return failure(error);
  }
}

/** إضافة طلاب لعدة صفوف دفعة واحدة من نص ملصوق (الاسم ⇥ الصف). يضيف ولا يستبدل القوائم الحالية. */
export async function bulkRosterAction(_: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { user, teacherId } = await ownedTeacher(formData);
    const defaultClass = field(formData, "className", 60);
    const createMissing = formData.get("createMissing") === "on";
    const entries = parseRosterPaste(field(formData, "names", 120_000), defaultClass);
    if (!entries.length) return { ok: false, message: "الصق الأسماء أولًا (سطر لكل طالب)." };
    if (entries.length > 1500) return { ok: false, message: "الحد الأعلى 1500 اسم في المرة الواحدة." };
    if (entries.some((entry) => !entry.className)) return { ok: false, message: "بعض الأسطر بلا صف. اختر صفًا افتراضيًا أو الصق عمود الصف مع الأسماء." };

    const db = getDb();
    const classRows = await db.select({ id: classes.id, name: classes.name }).from(classes).where(and(eq(classes.userId, user.id), eq(classes.teacherProfileId, teacherId)));
    const byKey = new Map(classRows.map((row) => [classKey(row.name), row]));

    const missing = [...new Set(entries.map((entry) => entry.className).filter((name) => !byKey.has(classKey(name))))];
    const skippedClasses: string[] = [];
    if (missing.length && createMissing) {
      const created = await db
        .insert(classes)
        .values(missing.map((name) => ({ userId: user.id, teacherProfileId: teacherId, name, stage: stageForClassName(name) })))
        .onConflictDoNothing()
        .returning({ id: classes.id, name: classes.name });
      created.forEach((row) => byKey.set(classKey(row.name), row));
    } else skippedClasses.push(...missing);

    const grouped = new Map<string, string[]>();
    for (const entry of entries) {
      const target = byKey.get(classKey(entry.className));
      if (!target) continue;
      grouped.set(target.id, [...(grouped.get(target.id) ?? []), entry.name]);
    }

    let added = 0;
    await db.transaction(async (tx) => {
      for (const [classId, names] of grouped) {
        const current = await tx.select({ id: students.id, name: students.name, active: students.active, position: students.position }).from(students).where(and(eq(students.classId, classId), eq(students.userId, user.id)));
        const byName = new Map(current.map((row) => [row.name, row]));
        const fresh = names.filter((name) => !byName.has(name));
        const revive = names.map((name) => byName.get(name)).filter((row): row is NonNullable<typeof row> => Boolean(row && !row.active));
        const activeAfter = current.filter((row) => row.active).length + fresh.length + revive.length;
        if (activeAfter > MAX_STUDENTS_PER_CLASS) {
          const label = byKey.size ? [...byKey.values()].find((row) => row.id === classId)?.name : "";
          throw new Error(`الصف ${label} سيتجاوز ${MAX_STUDENTS_PER_CLASS} طالبًا. راجع القائمة.`);
        }
        let position = current.reduce((top, row) => Math.max(top, row.position), 0);
        if (fresh.length) await tx.insert(students).values(fresh.map((name) => ({ userId: user.id, teacherProfileId: teacherId, classId, name, position: ++position, active: true }))).onConflictDoNothing();
        if (revive.length) await tx.update(students).set({ active: true, updatedAt: new Date() }).where(inArray(students.id, revive.map((row) => row.id)));
        added += fresh.length + revive.length;
      }
    });

    await writeAuditLog(user, "roster_bulk_added", "إضافة طلاب لعدة صفوف", { added, classes: grouped.size });
    refresh();
    const extra = skippedClasses.length ? ` تم تجاهل أسطر الصفوف غير الموجودة: ${skippedClasses.join("، ")}.` : "";
    return { ok: true, message: `تمت إضافة ${added} طالب إلى ${grouped.size} صف.${extra}` };
  } catch (error) {
    return failure(error);
  }
}
