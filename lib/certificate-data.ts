import "server-only";

import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { teacherProfiles, type TeacherProfile } from "@/db/schema";
import { normalizeSettings, type CertificateSettings } from "@/lib/certificates";
import type { CertificateBranding } from "@/components/print/certificate-view";

export async function getTeacherProfile(userId: string, teacherId?: string | null) {
  const db = getDb();
  const rows = await db.select().from(teacherProfiles).where(eq(teacherProfiles.userId, userId)).orderBy(asc(teacherProfiles.createdAt));
  const profile = rows.find((item) => item.id === teacherId) ?? rows[0] ?? null;
  return { profile, profiles: rows };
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
  };
}
