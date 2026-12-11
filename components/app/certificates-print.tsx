import { and, asc, count, eq } from "drizzle-orm";
import { Palette, Printer, Users } from "lucide-react";
import Link from "next/link";
import { CertificateThumb } from "@/components/app/certificate-thumb";
import { CertificateView } from "@/components/print/certificate-view";
import { getDb } from "@/db";
import { awardCertificates } from "@/db/schema";
import type { TeacherProfile } from "@/db/schema";
import { profileBranding, profileSettings } from "@/lib/certificate-data";
import { compareClasses } from "@/lib/certificate-tabs";
import { CERTIFICATE_DESIGNS, stageForClass, type CertificateDesign, type CertificateStage } from "@/lib/certificates";

/** القسم 3: ملخص ما سيُطبع ومعاينة بيانات حقيقية، ثم زر الطباعة. */
export async function CertificatesPrint({ userId, profile, base, activeClass }: { userId: string; profile: TeacherProfile; base: string; activeClass?: string }) {
  const db = getDb();
  const settings = profileSettings(profile);
  const branding = profileBranding(profile, settings);
  const owner = and(eq(awardCertificates.userId, userId), eq(awardCertificates.teacherProfileId, profile.id));

  const grouped = await db.select({ className: awardCertificates.className, total: count() }).from(awardCertificates).where(owner).groupBy(awardCertificates.className);
  const classRows = grouped.sort((a, b) => compareClasses(a.className, b.className));
  const total = classRows.reduce((sum, row) => sum + row.total, 0);

  if (!total) {
    return (
      <section className="card">
        <div className="empty-state">
          <Printer size={38} />
          <div>لا توجد شهادات للطباعة بعد.</div>
          <Link className="btn btn-primary" style={{ marginTop: 14 }} href={`${base}&tab=students`}><Users size={17} />ابدأ بإضافة الطلاب</Link>
        </div>
      </section>
    );
  }

  const designLabel = (value: string) => CERTIFICATE_DESIGNS.find((design) => design.value === value)?.label ?? value;
  const stageDesign: Record<CertificateStage, CertificateDesign> = { kids: settings.kidsDesign, formal: settings.formalDesign };
  const scoped = activeClass && classRows.some((row) => row.className === activeClass) ? activeClass : "";
  const printBase = `/print/certificates?teacherId=${profile.id}`;
  const scopedTotal = scoped ? classRows.find((row) => row.className === scoped)?.total ?? 0 : total;

  const sampleClasses = (["kids", "formal"] as const)
    .map((stage) => classRows.find((row) => stageForClass(row.className) === stage)?.className)
    .filter((name): name is string => Boolean(name));
  const samples = await Promise.all(
    sampleClasses.map(async (className) => {
      const [row] = await db.select().from(awardCertificates).where(and(owner, eq(awardCertificates.className, className))).orderBy(asc(awardCertificates.createdAt)).limit(1);
      return row;
    }),
  );

  return (
    <div className="cert-print-layout">
      <section className="card cert-print-summary">
        <div className="card-title">
          <div>
            <h2>جاهز للطباعة</h2>
            <span className="cert-hint">الطباعة بالعرض (Landscape) على A4، ويمكن حفظها PDF من نافذة الطباعة.</span>
          </div>
        </div>

        <div className="register-summary">
          <div><span>إجمالي الشهادات</span><strong>{total}</strong></div>
          <div><span>عدد الصفوف</span><strong>{classRows.length}</strong></div>
          <div><span>تصميم الأطفال (1–4)</span><strong style={{ fontSize: ".95rem" }}>{designLabel(settings.kidsDesign)}</strong></div>
          <div><span>التصميم الرسمي (5+)</span><strong style={{ fontSize: ".95rem" }}>{designLabel(settings.formalDesign)}</strong></div>
        </div>

        <a className="btn btn-primary cert-print-main" href={scoped ? `${printBase}&class=${encodeURIComponent(scoped)}` : printBase} target="_blank" rel="noreferrer">
          <Printer size={19} />{scoped ? `طباعة شهادات ${scoped} (${scopedTotal})` : `طباعة كل الشهادات (${total})`}
        </a>

        <div className="data-table-wrap" style={{ marginTop: 16 }}>
          <table className="data-table">
            <thead><tr><th>الصف</th><th>عدد الشهادات</th><th>التصميم</th><th /></tr></thead>
            <tbody>
              {classRows.map((row) => {
                const stage = stageForClass(row.className);
                return (
                  <tr key={row.className} className={scoped === row.className ? "is-selected" : undefined}>
                    <td><strong>{row.className}</strong></td>
                    <td>{row.total}</td>
                    <td><span className={`cert-stage-pill ${stage}`}>{designLabel(stageDesign[stage])}</span></td>
                    <td style={{ textAlign: "left" }}>
                      <a className="btn btn-secondary btn-small" href={`${printBase}&class=${encodeURIComponent(row.className)}`} target="_blank" rel="noreferrer"><Printer size={15} />طباعة الصف</a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <aside className="cert-print-previews">
        {samples.map((row) => {
          const stage = stageForClass(row.className);
          return (
            <section className="card" key={row.id}>
              <div className="card-title">
                <div>
                  <h3>معاينة {stage === "kids" ? "شهادة الأطفال" : "الشهادة الرسمية"}</h3>
                  <span className="cert-hint">{designLabel(stageDesign[stage])} — {row.studentName}</span>
                </div>
              </div>
              <CertificateThumb>
                <CertificateView design={stageDesign[stage]} branding={branding} data={row} />
              </CertificateThumb>
            </section>
          );
        })}
        <Link className="btn btn-secondary" href={`${base}&tab=settings&section=design`}><Palette size={17} />تغيير التصميم أو العبارات</Link>
      </aside>
    </div>
  );
}
