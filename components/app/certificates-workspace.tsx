import { and, asc, count, desc, eq } from "drizzle-orm";
import { Award, Palette, PenLine, Printer, Trash2, UserPlus, Users } from "lucide-react";
import { addCertificateAction, addCertificatesFromRosterAction, deleteCertificatesAction } from "@/app/certificate-actions";
import { ConfirmSubmit } from "@/components/app/confirm-submit";
import { CertificateSettingsForm } from "@/components/app/certificate-settings-form";
import { CertificateTextsEditor } from "@/components/app/certificate-texts-editor";
import { CertificateTable, type CertificateRow } from "@/components/app/certificate-table";
import { CertificateThumb } from "@/components/app/certificate-thumb";
import { CertificateUploadForm } from "@/components/app/certificate-upload-form";
import { CertificateView } from "@/components/print/certificate-view";
import { getDb } from "@/db";
import { awardCertificates, classes, students } from "@/db/schema";
import type { User } from "@/db/schema";
import { certificatesPath, getTeacherProfile, profileBranding, profileSettings, signatureDefaults } from "@/lib/certificate-data";
import { AWARD_TYPES, CERTIFICATE_DESIGNS, parseGradeLevel, stageForClass } from "@/lib/certificates";

function compareClasses(a: string, b: string) {
  const ga = parseGradeLevel(a) ?? 99;
  const gb = parseGradeLevel(b) ?? 99;
  return ga - gb || a.localeCompare(b, "ar");
}

export type CertificatesQuery = { teacherId?: string; class?: string };

export async function CertificatesWorkspace({ user, query }: { user: User; query: CertificatesQuery }) {
  const isAdmin = user.role === "admin";
  const { profile } = await getTeacherProfile(user, query.teacherId);
  if (!profile) return <div className="empty-state">لا يوجد معلم في هذا الحساب.</div>;

  const db = getDb();
  const settings = profileSettings(profile);
  const branding = profileBranding(profile, settings);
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
    db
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
  const activeClass = query.class && classCounts.has(query.class) ? query.class : "";
  const rows: CertificateRow[] = allRows
    .filter((row) => !activeClass || row.className === activeClass)
    .map((row) => ({ ...row, stage: stageForClass(row.className) }));
  const base = `${certificatesPath(user)}?teacherId=${profile.id}`;
  const printBase = `/print/certificates?teacherId=${profile.id}`;

  const sample = {
    teacherName: defaults.teacherName || "اسم مربي الصف",
    managerName: defaults.principalName || "اسم مدير المدرسة",
    academicYear: profile.academicYear,
    awardType: "excellence",
    gender: settings.defaultGender,
  };
  const previews = Object.fromEntries(
    CERTIFICATE_DESIGNS.map((design) => [
      design.value,
      <CertificateThumb key={design.value}>
        <CertificateView
          design={design.value}
          branding={branding}
          data={{ ...sample, studentName: settings.defaultGender === "female" ? "سارة محمود حسن" : "محمد أحمد علي", className: design.stage === "kids" ? "الثالث أ" : "السادس ب" }}
        />
      </CertificateThumb>,
    ]),
  );

  return (
    <>
      <header className="page-header">
        <div>
          {isAdmin ? <span className="eyebrow">حساب مدير النظام</span> : null}
          <h1>شهادات التقدير</h1>
          <p>شهادات جاهزة للطباعة بالعرض على A4 أو للتحميل PDF. تصميم طفولي للصفوف 1–4 وتصميم رسمي للصفوف 5 فما فوق، ويمكنك تغيير نوع أي شهادة.</p>
        </div>
        <div className="header-actions">
          <span className="badge">{allRows.length} شهادة</span>
          <span className="badge badge-gold">{classNames.length} صف</span>
        </div>
      </header>

      <section className="card" style={{ marginBottom: 18 }}>
        <div className="card-title">
          <Award color="var(--green)" />
          <div>
            <h2>رفع أسماء الطلاب من ملف إكسل</h2>
            <span style={{ color: "var(--muted)" }}>الأعمدة: اسم الطالب، الصف، اسم مربي الصف، اسم مدير المدرسة — ونوع الشهادة والجنس اختياريان.</span>
          </div>
        </div>
        <CertificateUploadForm teacherId={profile.id} academicYear={profile.academicYear} defaultGender={settings.defaultGender} />
      </section>

      <div className={isAdmin ? undefined : "cert-two-cols"} style={{ marginBottom: 18 }}>
        <section className="card">
          <div className="card-title">
            <UserPlus color="var(--green)" />
            <div>
              <h2>إضافة طالب واحد</h2>
              <span style={{ color: "var(--muted)" }}>لشهادة سريعة لطالب بعينه بنوع تقدير مختلف.</span>
            </div>
          </div>
          <form action={addCertificateAction} className="form-grid">
            <input type="hidden" name="teacherId" value={profile.id} />
            <div className="form-row">
              <div className="field">
                <label htmlFor="one-name">اسم الطالب</label>
                <input className="input" id="one-name" name="studentName" required minLength={2} />
              </div>
              <div className="field">
                <label htmlFor="one-class">الصف</label>
                <input className="input" id="one-class" name="className" required list="cert-class-list" placeholder="مثال: الرابع أ" />
                <datalist id="cert-class-list">
                  {[...new Set([...classNames, ...rosterClasses.map((item) => item.name)])].map((name) => <option key={name} value={name} />)}
                </datalist>
              </div>
            </div>
            <div className="form-row">
              <div className="field">
                <label htmlFor="one-type">نوع الشهادة</label>
                <select className="input" id="one-type" name="awardType" defaultValue="excellence">
                  {AWARD_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="one-gender">الجنس</label>
                <select className="input" id="one-gender" name="gender" defaultValue={settings.defaultGender}>
                  <option value="male">ذكر</option>
                  <option value="female">أنثى</option>
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="field">
                <label htmlFor="one-teacher">مربي الصف</label>
                <input className="input" id="one-teacher" name="teacherName" defaultValue={defaults.teacherName} />
              </div>
              <div className="field">
                <label htmlFor="one-manager">مدير المدرسة</label>
                <input className="input" id="one-manager" name="managerName" defaultValue={defaults.principalName} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="one-reason">عبارة تقدير خاصة (اختياري — تحل محل العبارة التلقائية)</label>
              <input className="input" id="one-reason" name="reason" maxLength={240} placeholder="مثال: لفوزه بالمركز الأول في مسابقة القراءة على مستوى المديرية" />
            </div>
            <div className="print-actions">
              <button className="btn btn-primary" type="submit" name="intent" value="print"><Printer size={17} />حفظ وطباعة</button>
              <button className="btn btn-secondary" type="submit" name="intent" value="save">حفظ فقط</button>
            </div>
          </form>
        </section>

        {isAdmin ? null : (
        <section className="card">
          <div className="card-title">
            <Users color="var(--green)" />
            <div>
              <h2>من صفوفي المسجّلة</h2>
              <span style={{ color: "var(--muted)" }}>أنشئ شهادات لكل طلاب صف أدخلته سابقًا في «بياناتي وصفوفي».</span>
            </div>
          </div>
          {rosterClasses.length ? (
            <form action={addCertificatesFromRosterAction} className="form-grid">
              <input type="hidden" name="teacherId" value={profile.id} />
              <div className="field">
                <label htmlFor="roster-class">الصف</label>
                <select className="input" id="roster-class" name="classId" required>
                  {rosterClasses.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.studentsCount} طالب)</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="field">
                  <label htmlFor="roster-type">نوع الشهادة</label>
                  <select className="input" id="roster-type" name="awardType" defaultValue="excellence">
                    {AWARD_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="roster-gender">الجنس</label>
                  <select className="input" id="roster-gender" name="gender" defaultValue={settings.defaultGender}>
                    <option value="male">ذكور</option>
                    <option value="female">إناث</option>
                  </select>
                </div>
              </div>
              <div className="print-actions">
                <button className="btn btn-primary" type="submit"><Users size={17} />إنشاء شهادات الصف</button>
              </div>
            </form>
          ) : (
            <div className="empty-state" style={{ padding: 18 }}>لا توجد صفوف مسجلة بعد. يمكنك إضافتها من صفحة «بياناتي وصفوفي».</div>
          )}
        </section>
        )}
      </div>

      <section className="card" style={{ marginBottom: 18 }}>
        <div className="card-title">
          <Printer color="var(--green)" />
          <div>
            <h2>الشهادات والطباعة</h2>
            <span style={{ color: "var(--muted)" }}>اختر صفًا لعرض شهاداته، أو حدّد طلابًا بعينهم. الطباعة بالعرض (Landscape) على A4.</span>
          </div>
        </div>

        {allRows.length ? (
          <>
            <nav className="cert-class-tabs" aria-label="تصفية حسب الصف">
              <a className={`cert-chip${activeClass ? "" : " active"}`} href={base}>كل الصفوف ({allRows.length})</a>
              {classNames.map((name) => (
                <a key={name} className={`cert-chip${activeClass === name ? " active" : ""}`} href={`${base}&class=${encodeURIComponent(name)}`}>
                  {name} ({classCounts.get(name)}) <span className={`cert-stage-dot ${stageForClass(name)}`} />
                </a>
              ))}
            </nav>

            <div className="cert-bulk-actions">
              <a className="btn btn-primary" href={activeClass ? `${printBase}&class=${encodeURIComponent(activeClass)}` : printBase} target="_blank" rel="noreferrer">
                <Printer size={17} />{activeClass ? `طباعة / تحميل PDF شهادات ${activeClass}` : "طباعة / تحميل PDF كل الشهادات"}
              </a>
              <form action={deleteCertificatesAction}>
                <input type="hidden" name="teacherId" value={profile.id} />
                <input type="hidden" name="scope" value={activeClass ? "class" : "all"} />
                <input type="hidden" name="className" value={activeClass} />
                <ConfirmSubmit className="btn btn-danger" message={activeClass ? `حذف جميع شهادات الصف ${activeClass}؟` : "حذف جميع الشهادات؟ لا يمكن التراجع."}><Trash2 size={16} />{activeClass ? `حذف شهادات ${activeClass}` : "حذف كل الشهادات"}</ConfirmSubmit>
              </form>
            </div>

            <CertificateTable rows={rows} teacherId={profile.id} />
          </>
        ) : (
          <div className="empty-state">
            <Award size={38} />
            <div>لا توجد شهادات بعد. ابدأ بتحميل نموذج الإكسل أو إضافة طالب.</div>
          </div>
        )}
      </section>

      <section className="card" id="texts" style={{ marginBottom: 18 }}>
        <div className="card-title">
          <PenLine color="var(--green)" />
          <div>
            <h2>عبارات الشهادة</h2>
            <span style={{ color: "var(--muted)" }}>عدّل كل نص في الشهادة وشاهد النتيجة فورًا. لكل مرحلة عباراتها، وتُطبَّق على جميع الشهادات.</span>
          </div>
        </div>
        <CertificateTextsEditor
          teacherId={profile.id}
          initialTexts={settings.texts}
          branding={branding}
          designs={{ kids: settings.kidsDesign, formal: settings.formalDesign }}
          sample={{ teacherName: sample.teacherName, managerName: sample.managerName, academicYear: sample.academicYear }}
          defaultGender={settings.defaultGender}
        />
      </section>

      <section className="card" id="design">
        <div className="card-title">
          <Palette color="var(--green)" />
          <div>
            <h2>التصميم والشعارات</h2>
            <span style={{ color: "var(--muted)" }}>اختر تصميمًا افتراضيًا لكل مرحلة (يمكن تبديله أيضًا من صفحة الطباعة)، وارفع شعار المدرسة.</span>
          </div>
        </div>
        <CertificateSettingsForm
          teacherId={profile.id}
          schoolName={profile.schoolName}
          settings={settings}
          schoolLogo={profile.schoolLogo}
          stateLogo={profile.stateLogo}
          previews={previews}
        />
      </section>
    </>
  );
}
