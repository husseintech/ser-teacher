import { and, asc, desc, eq } from "drizzle-orm";
import { Award, Printer } from "lucide-react";
import { saveSchoolLogoAction } from "@/app/actions";
import { AwardCertificateUploadForm } from "@/components/app/certificate-upload-form";
import { getDb } from "@/db";
import { awardCertificates, teacherProfiles } from "@/db/schema";
import { requireTeacher } from "@/lib/auth";

export const metadata = { title: "شهادات تقدير" };

export default async function CertificatesPage({ searchParams }: { searchParams: Promise<{ teacherId?: string }> }) {
  const user = await requireTeacher();
  const query = await searchParams;
  const db = getDb();
  const teacherRows = await db.select().from(teacherProfiles).where(eq(teacherProfiles.userId, user.id)).orderBy(asc(teacherProfiles.createdAt));
  const profile = teacherRows.find((item) => item.id === query.teacherId) ?? teacherRows[0];
  if (!profile) return <div className="empty-state">لا يوجد معلم في هذا الحساب.</div>;

  const certificates = await db
    .select()
    .from(awardCertificates)
    .where(and(eq(awardCertificates.userId, user.id), eq(awardCertificates.teacherProfileId, profile.id)))
    .orderBy(desc(awardCertificates.createdAt));

  return (
    <>
      <header className="page-header">
        <div>
          <h1>شهادات التقدير</h1>
          <p>ارفع ملف إكسل يحتوي على بيانات الشهادات، ثم قم بإنشاء شهادة تقدير لكل متفوق ورقّها بتصميمها.</p>
        </div>
      </header>

      <section className="card" style={{ marginBottom: 18 }}>
        <div className="card-title">
          <Award color="var(--green)" />
          <div>
            <h2>رفع ملف إكسل وإنشاء الشهادات</h2>
            <span style={{ color: "var(--muted)" }}>الأعمدة المتوقعة: اسم الطالب، الصف، اسم مربي الصف، اسم مدير المدرسة</span>
          </div>
        </div>
        <AwardCertificateUploadForm teacherId={profile.id} />
      </section>

      <section className="card" style={{ marginBottom: 18 }}>
        <div className="card-title">
          <Award color="var(--green)" />
          <div>
            <h2>رفع شعار المدرسة</h2>
            <span style={{ color: "var(--muted)" }}>يظهر شعار المدرسة داخل تصميم الشهادة وشعار الدولة.</span>
          </div>
        </div>
        <form action={saveSchoolLogoAction} className="inline-form">
          <input type="hidden" name="teacherId" value={profile.id} />
          <div className="field">
            <label htmlFor="schoolLogo">شعار المدرسة (صورة)</label>
            <input className="input" id="schoolLogo" name="logo" type="file" accept="image/*" required />
          </div>
          <button className="btn btn-primary" type="submit">رفع الشعار</button>
        </form>
      </section>

      <section className="card">
        <div className="card-title">
          <div>
            <h2>الشهادات المولدة</h2>
            <span style={{ color: "var(--muted)" }}>{certificates.length} شهادة</span>
          </div>
          <Award color="var(--green)" />
        </div>

        {certificates.length ? (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>اسم الطالب</th>
                  <th>الصف</th>
                  <th>اسم مربي الصف</th>
                  <th>اسم مدير المدرسة</th>
                  <th>العام الدراسي</th>
                  <th>الطباعة</th>
                </tr>
              </thead>
              <tbody>
                {certificates.map((certificate) => (
                  <tr key={certificate.id}>
                    <td>{certificate.studentName}</td>
                    <td>{certificate.className}</td>
                    <td>{certificate.teacherName}</td>
                    <td>{certificate.managerName}</td>
                    <td dir="ltr">{certificate.academicYear}</td>
                    <td>
                      <a className="btn btn-secondary btn-small" href={`/print/certificate/${certificate.id}/view`} target="_blank" rel="noreferrer">
                        <Printer size={15} style={{ verticalAlign: "middle", marginLeft: 5 }} />
                        طباعة الشهادة
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <Award size={38} />
            <div>لم تُنشأ شهادات بعد. ارفع ملف الإكسل لإنشاء الشهادات.</div>
          </div>
        )}
      </section>
    </>
  );
}
