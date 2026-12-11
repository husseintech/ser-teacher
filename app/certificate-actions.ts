"use server";

import { and, asc, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { awardCertificates, classes, students, teacherProfiles } from "@/db/schema";
import { writeAuditLog } from "@/lib/audit";
import { requireUser } from "@/lib/auth";
import { certificatesPath, getTeacherProfile, profileSettings, signatureDefaults } from "@/lib/certificate-data";
import { isAwardType, normalizeSettings, normalizeTexts, parseAwardType, parseGender, STATE_LOGO_MODES } from "@/lib/certificates";

const MAX_LOGO_LENGTH = 1_500_000; // ~1.1MB صورة بعد الضغط داخل المتصفح

function text(formData: FormData, key: string, max = 120) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function imageDataUrl(formData: FormData, key: string) {
  const value = text(formData, key, MAX_LOGO_LENGTH + 10);
  if (!value) return null;
  if (!/^data:image\/(png|jpeg|webp|svg\+xml|gif);base64,/.test(value)) throw new Error("صيغة الصورة غير مدعومة.");
  if (value.length > MAX_LOGO_LENGTH) throw new Error("حجم الصورة كبير جدًا. اختر صورة أصغر.");
  return value;
}

async function ownedProfile(formData: FormData) {
  const user = await requireUser();
  const teacherId = text(formData, "teacherId", 64);
  const { profile } = await getTeacherProfile(user, teacherId);
  if (!profile) throw new Error("لا يوجد معلم في هذا الحساب.");
  return { user, profile };
}

function back(user: { role: string }, profileId: string, className?: string, tab: "students" | "settings" | "print" = "students") {
  const params = new URLSearchParams({ teacherId: profileId, tab });
  if (className) params.set("class", className);
  return `${certificatesPath(user)}?${params.toString()}`;
}

function refresh() {
  revalidatePath("/certificates");
  revalidatePath("/admin/certificates");
}

export async function saveCertificateSettingsAction(formData: FormData) {
  const { user, profile } = await ownedProfile(formData);
  const current = profileSettings(profile);
  const settings = normalizeSettings({
    ...current,
    principalName: text(formData, "principalName"),
    kidsDesign: text(formData, "kidsDesign"),
    formalDesign: text(formData, "formalDesign"),
    stateLogoMode: STATE_LOGO_MODES.some((m) => m.value === text(formData, "stateLogoMode")) ? text(formData, "stateLogoMode") : current.stateLogoMode,
    defaultGender: text(formData, "defaultGender") === "female" ? "female" : "male",
    showMinistryHeader: formData.get("showMinistryHeader") === "on",
  });

  const schoolLogo = imageDataUrl(formData, "schoolLogoData");
  const stateLogo = imageDataUrl(formData, "stateLogoData");
  const removeSchoolLogo = formData.get("removeSchoolLogo") === "on";
  const schoolName = text(formData, "schoolName", 150);

  await getDb()
    .update(teacherProfiles)
    .set({
      certificateSettings: settings,
      ...(schoolName ? { schoolName } : {}),
      ...(schoolLogo ? { schoolLogo } : removeSchoolLogo ? { schoolLogo: null } : {}),
      ...(stateLogo ? { stateLogo } : {}),
      updatedAt: new Date(),
    })
    .where(eq(teacherProfiles.id, profile.id));

  await writeAuditLog(user, "certificate_settings_saved", "حفظ إعدادات شهادات التقدير", { teacherId: profile.id });
  refresh();
}

/** حفظ عبارات الشهادة (قوالب مرحلة الأطفال والمرحلة الرسمية). */
export async function saveCertificateTextsAction(formData: FormData) {
  const { user, profile } = await ownedProfile(formData);
  const current = profileSettings(profile);
  let raw: unknown = {};
  try {
    raw = JSON.parse(text(formData, "texts", 20_000) || "{}");
  } catch {
    throw new Error("تعذر قراءة العبارات.");
  }
  const settings = { ...current, texts: normalizeTexts(raw) };
  await getDb().update(teacherProfiles).set({ certificateSettings: settings, updatedAt: new Date() }).where(eq(teacherProfiles.id, profile.id));
  await writeAuditLog(user, "certificate_texts_saved", "تعديل عبارات شهادات التقدير", { teacherId: profile.id });
  refresh();
}

const addSchema = z.object({
  studentName: z.string().min(2, "اكتب اسم الطالب.").max(120),
  className: z.string().min(1, "اكتب الصف.").max(60),
});

export async function addCertificateAction(formData: FormData) {
  const { user, profile } = await ownedProfile(formData);
  const settings = profileSettings(profile);
  const parsed = addSchema.parse({ studentName: text(formData, "studentName"), className: text(formData, "className", 60) });
  const awardType = parseAwardType(text(formData, "awardType"));
  const [inserted] = await getDb()
    .insert(awardCertificates)
    .values({
      userId: user.id,
      teacherProfileId: profile.id,
      studentName: parsed.studentName,
      className: parsed.className,
      teacherName: text(formData, "teacherName") || signatureDefaults(user, profile, settings).teacherName,
      managerName: text(formData, "managerName") || signatureDefaults(user, profile, settings).principalName,
      academicYear: text(formData, "academicYear", 20) || profile.academicYear,
      reason: text(formData, "reason", 240),
      awardType,
      gender: parseGender(text(formData, "gender"), settings.defaultGender),
    })
    .returning({ id: awardCertificates.id });

  await writeAuditLog(user, "certificate_added", "إضافة شهادة تقدير لطالب", { teacherId: profile.id });
  refresh();
  if (formData.get("intent") === "print") redirect(`/print/certificates?teacherId=${profile.id}&ids=${inserted.id}`);
  redirect(back(user, profile.id, parsed.className));
}

/** إنشاء شهادات لكل طلاب صف مسجّل مسبقًا في "بياناتي وصفوفي". */
export async function addCertificatesFromRosterAction(formData: FormData) {
  const { user, profile } = await ownedProfile(formData);
  const settings = profileSettings(profile);
  const classId = z.string().uuid().parse(text(formData, "classId", 64));
  const db = getDb();
  const [schoolClass] = await db
    .select({ id: classes.id, name: classes.name })
    .from(classes)
    .where(and(eq(classes.id, classId), eq(classes.userId, user.id), eq(classes.teacherProfileId, profile.id)))
    .limit(1);
  if (!schoolClass) throw new Error("الصف غير موجود.");
  const roster = await db
    .select({ id: students.id, name: students.name })
    .from(students)
    .where(and(eq(students.classId, schoolClass.id), eq(students.userId, user.id), eq(students.active, true)))
    .orderBy(asc(students.position));
  if (!roster.length) redirect(back(user, profile.id, schoolClass.name));

  const awardType = parseAwardType(text(formData, "awardType"));
  const gender = parseGender(text(formData, "gender"), settings.defaultGender);
  await db.insert(awardCertificates).values(
    roster.map((student) => ({
      userId: user.id,
      teacherProfileId: profile.id,
      studentId: student.id,
      studentName: student.name,
      className: schoolClass.name,
      teacherName: text(formData, "teacherName") || profile.name,
      managerName: settings.principalName,
      academicYear: profile.academicYear,
      awardType,
      gender,
    })),
  );
  await writeAuditLog(user, "certificates_from_roster", "إنشاء شهادات لطلاب صف", { teacherId: profile.id, count: roster.length });
  refresh();
  redirect(back(user, profile.id, schoolClass.name));
}

/** إنشاء شهادات من أسماء ملصوقة (سطر لكل طالب). يدعم سطرًا بصيغة «الاسم ⇥ الصف» عند اللصق من إكسل. */
export async function addCertificatesFromNamesAction(formData: FormData) {
  const { user, profile } = await ownedProfile(formData);
  const settings = profileSettings(profile);
  const defaultClass = text(formData, "className", 60);
  const seen = new Set<string>();
  const entries: { name: string; className: string }[] = [];
  for (const rawLine of text(formData, "names", 40_000).split(/\r?\n/)) {
    const cells = rawLine.split("\t");
    const name = cells[0].replace(/^\s*[0-9\u0660-\u0669]+\s*[.\-)\u2013]\s*/, "").replace(/\s+/g, " ").trim().slice(0, 120);
    const className = (cells[1] ?? "").trim().slice(0, 60) || defaultClass;
    if (name.length < 2 || !className) continue;
    const key = `${className}|${name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push({ name, className });
    if (entries.length >= 600) break;
  }
  if (!entries.length) throw new Error("اكتب اسم الصف والصق اسمًا واحدًا على الأقل (سطر لكل طالب).");

  const awardType = parseAwardType(text(formData, "awardType"));
  const gender = parseGender(text(formData, "gender"), settings.defaultGender);
  const defaults = signatureDefaults(user, profile, settings);
  await getDb().insert(awardCertificates).values(
    entries.map((entry) => ({
      userId: user.id,
      teacherProfileId: profile.id,
      studentName: entry.name,
      className: entry.className,
      teacherName: text(formData, "teacherName") || defaults.teacherName,
      managerName: text(formData, "managerName") || defaults.principalName,
      academicYear: profile.academicYear,
      awardType,
      gender,
    })),
  );
  await writeAuditLog(user, "certificates_from_names", "إنشاء شهادات من أسماء ملصوقة", { teacherId: profile.id, count: entries.length });
  refresh();
  redirect(back(user, profile.id, entries[0].className));
}

export async function updateCertificateAction(formData: FormData) {
  const { user, profile } = await ownedProfile(formData);
  const id = z.string().uuid().parse(text(formData, "id", 64));
  const awardType = text(formData, "awardType");
  const gender = text(formData, "gender");
  const reason = formData.has("reason") ? text(formData, "reason", 240) : null;
  await getDb()
    .update(awardCertificates)
    .set({
      ...(isAwardType(awardType) ? { awardType } : {}),
      ...(gender === "male" || gender === "female" ? { gender } : {}),
      ...(reason !== null ? { reason } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(awardCertificates.id, id), eq(awardCertificates.userId, user.id), eq(awardCertificates.teacherProfileId, profile.id)));
  refresh();
}

export async function deleteCertificatesAction(formData: FormData) {
  const { user, profile } = await ownedProfile(formData);
  const ids = formData.getAll("ids").filter((value): value is string => typeof value === "string" && z.string().uuid().safeParse(value).success);
  const className = text(formData, "className", 60);
  const scope = text(formData, "scope", 10);
  const db = getDb();
  const owner = and(eq(awardCertificates.userId, user.id), eq(awardCertificates.teacherProfileId, profile.id));

  if (ids.length) await db.delete(awardCertificates).where(and(owner, inArray(awardCertificates.id, ids)));
  else if (scope === "class" && className) await db.delete(awardCertificates).where(and(owner, eq(awardCertificates.className, className)));
  else if (scope === "all") await db.delete(awardCertificates).where(owner);
  else return;

  await writeAuditLog(user, "certificates_deleted", "حذف شهادات تقدير", { teacherId: profile.id, scope: ids.length ? "ids" : scope });
  refresh();
  if (!ids.length) redirect(back(user, profile.id));
}
