import { and, asc, eq, inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CertificateToolbar } from "@/components/print/certificate-toolbar";
import { CertificateView } from "@/components/print/certificate-view";
import { getDb } from "@/db";
import { awardCertificates } from "@/db/schema";
import { writeAuditLog } from "@/lib/audit";
import { requireTeacher } from "@/lib/auth";
import { getTeacherProfile, profileBranding, profileSettings } from "@/lib/certificate-data";
import { designStage, isDesign, parseGradeLevel, stageForClass } from "@/lib/certificates";

export const dynamic = "force-dynamic";
export const metadata = { title: "طباعة شهادات التقدير" };

type Query = { teacherId?: string; class?: string; ids?: string; kids?: string; formal?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function PrintCertificatesPage({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await requireTeacher();
  const query = await searchParams;
  const { profile } = await getTeacherProfile(user.id, query.teacherId);
  if (!profile) notFound();

  const settings = profileSettings(profile);
  const branding = profileBranding(profile, settings);
  const kidsDesign = isDesign(query.kids) && designStage(query.kids) === "kids" ? query.kids : settings.kidsDesign;
  const formalDesign = isDesign(query.formal) && designStage(query.formal) === "formal" ? query.formal : settings.formalDesign;

  const ids = (query.ids ?? "").split(",").filter((id) => UUID.test(id)).slice(0, 2000);
  const filters = [eq(awardCertificates.userId, user.id), eq(awardCertificates.teacherProfileId, profile.id)];
  if (ids.length) filters.push(inArray(awardCertificates.id, ids));
  else if (query.class) filters.push(eq(awardCertificates.className, query.class));

  const rows = await getDb().select().from(awardCertificates).where(and(...filters)).orderBy(asc(awardCertificates.className), asc(awardCertificates.createdAt));
  if (!rows.length) notFound();
  rows.sort((a, b) => (parseGradeLevel(a.className) ?? 99) - (parseGradeLevel(b.className) ?? 99) || a.className.localeCompare(b.className, "ar"));

  const stages = rows.map((row) => stageForClass(row.className));
  await writeAuditLog(user, "print_opened", "فتح شهادات التقدير للطباعة", { type: "certificates", count: rows.length });
  const fileName = rows.length === 1 ? `شهادة-${rows[0].studentName}` : query.class ? `شهادات-${query.class}` : "شهادات-التقدير";

  return (
    <main className="cert-print-root">
      {/* يضمن الاتجاه العرضي حتى في المتصفحات التي لا تدعم @page المسماة */}
      <style>{"@page { size: A4 landscape; margin: 0; }"}</style>
      <Suspense>
        <CertificateToolbar
          count={rows.length}
          kidsDesign={kidsDesign}
          formalDesign={formalDesign}
          hasKids={stages.includes("kids")}
          hasFormal={stages.includes("formal")}
          fileName={fileName.replace(/[\\/:*?"<>|]+/g, "-")}
        />
      </Suspense>
      <div className="cert-scroll">
        {rows.map((row, index) => (
          <CertificateView key={row.id} data={row} branding={branding} design={stages[index] === "kids" ? kidsDesign : formalDesign} />
        ))}
      </div>
    </main>
  );
}
