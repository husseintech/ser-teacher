import { and, asc, count, desc, eq } from "drizzle-orm";
import { ArrowLeft, Award, Printer, Trash2 } from "lucide-react";
import Link from "next/link";
import { deleteCertificatesAction } from "@/app/certificate-actions";
import { CertificateAddPanel } from "@/components/app/certificate-add-panel";
import { CertificateTable, type CertificateRow } from "@/components/app/certificate-table";
import { ConfirmSubmit } from "@/components/app/confirm-submit";
import { getDb } from "@/db";
import { awardCertificates, classes, students } from "@/db/schema";
import type { TeacherProfile, User } from "@/db/schema";
import { compareClasses } from "@/lib/certificate-tabs";
import { profileSettings, signatureDefaults } from "@/lib/certificate-data";
import { stageForClass } from "@/lib/certificates";

/** القسم 1: إدخال الطلاب (يمين) وقائمة الشهادات واختيارها (يسار). لا تصميم ولا طباعة هنا. */
export async function CertificatesStudents({ user, profile, base, activeClass: requestedClass }: { user: User; profile: TeacherProfile; base: string; activeClass?: string }) {
  const isAdmin = user.role === "admin";
  const db = getDb();
  const settings = profileSettings(profile);
  const defaults = signatureDefaults(user, profile, settings);

  const [allRows, rosterClasses] = await Promise.all([
    db
      .select({
        id: awardCertificates.id,
        studentName: awardCertificates.studentName,
        className: awardCertificates.className,
        teacherName: awardCertificates.teacherName,
        managerName: awardCertificates.managerName,
        awardType: awardCertificates.awardType,
        gender: awardCertificates.gender,
        reason: awardCertificates.reason,
      })
      .from(awardCertificates)
      .where(and(eq(awardCertificates.userId, user.id), eq(awardCertificates.teacherProfileId, profile.id)))
      .orderBy(asc(awardCertificates.className), desc(awardCertificates.createdAt)),
    isAdmin
      ? Promise.resolve([] as { id: string; name: string; studentsCount: number }[])
      : db
          .select({ id: classes.id, name: classes.name, studentsCount: count(students.id) })
          .from(classes)
          .leftJoin(students, and(eq(students.classId, classes.id), eq(students.active, true)))
          .where(and(eq(classes.userId, user.id), eq(classes.teacherProfileId, profile.id)))
          .groupBy(classes.id, classes.name)
          .orderBy(asc(classes.name)),
  ]);

  const classCounts = new Map<string, number>();
  allRows.forEach((row) => classCounts.set(row.className, (classCounts.get(row.className) ?? 0) + 1));
  const classNames = [...classCounts.keys()].sort(compareClasses);
  const activeClass = requestedClass && classCounts.has(requestedClass) ? requestedClass : "";
  const rows: CertificateRow[] = allRows.filter((row) => !activeClass || row.className === activeClass).map((row) => ({ ...row, stage: stageForClass(row.className) }));
  const tabBase = `${base}&tab=students`;

  return (
    <div className="cert-students-layout">
      <CertificateAddPanel
        teacherId={profile.id}
        isAdmin={isAdmin}
        academicYear={profile.academicYear}
        defaultGender={settings.defaultGender}
        defaultTeacherName={defaults.teacherName}
        defaultManagerName={defaults.principalName}
        classNames={classNames}
        rosterClasses={rosterClasses}
        activeClass={activeClass}
      />

      <section className="card cert-list-card" aria-labelledby="cert-list-title">
        <div className="card-title">
          <div>
            <h2 id="cert-list-title">قائمة الشهادات</h2>
            <span className="cert-hint">{allRows.length ? "حدّد طلابًا لتغيير نوع شهادتهم أو حذفها أو طباعتها." : "ستظهر هنا الشهادات التي تنشئها."}</span>
          </div>
        </div>

        {allRows.length ? (
          <>
            <nav className="cert-class-tabs" aria-label="تصفية حسب الصف">
              <Link className={`cert-chip${activeClass ? "" : " active"}`} href={tabBase}>كل الصفوف ({allRows.length})</Link>
              {classNames.map((name) => (
                <Link key={name} className={`cert-chip${activeClass === name ? " active" : ""}`} href={`${tabBase}&class=${encodeURIComponent(name)}`}>
                  {name} ({classCounts.get(name)}) <span className={`cert-stage-dot ${stageForClass(name)}`} />
                </Link>
              ))}
            </nav>

            <CertificateTable rows={rows} teacherId={profile.id} />

            <div className="cert-list-footer">
              <form action={deleteCertificatesAction}>
                <input type="hidden" name="teacherId" value={profile.id} />
                <input type="hidden" name="scope" value={activeClass ? "class" : "all"} />
                <input type="hidden" name="className" value={activeClass} />
                <ConfirmSubmit className="btn btn-danger btn-small" message={activeClass ? `حذف جميع شهادات الصف ${activeClass}؟` : "حذف جميع الشهادات؟ لا يمكن التراجع."}>
                  <Trash2 size={15} />{activeClass ? `حذف شهادات ${activeClass}` : "حذف كل الشهادات"}
                </ConfirmSubmit>
              </form>
              <Link className="btn btn-primary" href={`${base}&tab=print${activeClass ? `&class=${encodeURIComponent(activeClass)}` : ""}`}>
                <Printer size={17} />التالي: المعاينة والطباعة<ArrowLeft size={16} />
              </Link>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <Award size={38} />
            <div>لا توجد شهادات بعد. ابدأ من اللوحة المجاورة: اختر صفًا من صفوفك، أو الصق الأسماء مباشرة.</div>
          </div>
        )}
      </section>
    </div>
  );
}
