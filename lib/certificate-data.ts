import "server-only";

import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { teacherProfiles, type TeacherProfile, type User } from "@/db/schema";
import { normalizeSettings, type CertificateSettings } from "@/lib/certificates";
import type { CertificateBranding } from "@/components/print/certificate-view";

type CertificateUser = Pick<User, "id" | "role" | "fullName">;

/** ملف المعلم الذي تُحفظ عليه الشهادات. لحساب المدير يُنشأ ملف خاص تلقائيًا عند أول استخدام. */
export async function getTeacherProfile(user: CertificateUser, teacherId?: string | null) {
  const db = getDb();
  let rows = await db.select().from(teacherProfiles).where(eq(teacherProfiles.userId, user.id)).orderBy(asc(teacherProfiles.createdAt));
  if (!rows.length && user.role === "admin") {
    await db.insert(teacherProfiles).values({ userId: user.id, name: user.fullName });
    rows = await db.select().from(teacherProfiles).where(eq(teacherProfiles.userId, user.id)).orderBy(asc(teacherProfiles.createdAt));
  }
  const profile = rows.find((item) => item.id === teacherId) ?? rows[0] ?? null;
  return { profile, profiles: rows };
}

export function certificatesPath(user: Pick<User, "role">) {
  return user.role === "admin" ? "/admin/certificates" : "/certificates";
}

/** الأسماء الافتراضية عند ترك الخانات فارغة: المعلم يوقّع كمربي صف، والمدير يوقّع كمدير مدرسة. */
export function signatureDefaults(user: Pick<User, "role" | "fullName">, profile: TeacherProfile, settings: CertificateSettings) {
  if (user.role === "admin") return { teacherName: "", principalName: settings.principalName || user.fullName };
  return { teacherName: profile.name, principalName: settings.principalName };
}

export function profileSettings(profile: TeacherProfile): CertificateSettings {
  return normalizeSettings(profile.certificateSettings);
}

export function profileBranding(profile: TeacherProfile, settings = profileSettings(profile)): CertificateBranding {
  return {
    schoolName: profile.schoolName,
    directorate: profile.directorate,
    schoolLogo: profile.schoolLogo,
    stateLogo: profile.stateLogo,
    stateLogoMode: settings.stateLogoMode === "custom" && !profile.stateLogo ? "emblem" : settings.stateLogoMode,
    showMinistryHeader: settings.showMinistryHeader,
    texts: settings.texts,
  };
}
