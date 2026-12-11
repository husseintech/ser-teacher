import { ArrowLeft, ArrowRight, BookOpenCheck, Award, CheckCircle2, AlertTriangle, Save } from "lucide-react";
import Link from "next/link";
import { addTeacherAction, deleteClassAction, deleteSubjectAction, saveProfileAction, syncRosterAction, updateClassStageAction, updateSubjectAction } from "@/app/actions";
import { DeleteClassButton } from "@/components/app/delete-class-button";
import { DeleteSubjectButton } from "@/components/app/delete-subject-button";
import { AssignmentMatrix } from "@/components/setup/assignment-matrix";
import { ClassesGenerator } from "@/components/setup/classes-generator";
import { SchoolImportCard } from "@/components/setup/school-import-card";
import { RosterBulkPaste } from "@/components/setup/roster-bulk-paste";
import { SubjectsQuickAdd } from "@/components/setup/subjects-quick-add";
import type { classes, students, subjects, TeacherProfile, User } from "@/db/schema";
import { MAX_STUDENTS_PER_CLASS } from "@/lib/setup-helpers";
import { neighborSteps, type SetupStep } from "@/lib/setup-steps";

type Ctx = {
  user: User;
  profile: TeacherProfile;
  teacherRows: TeacherProfile[];
  subjectRows: (typeof subjects.$inferSelect)[];
  classRows: (typeof classes.$inferSelect)[];
  assignmentRows: { id: string; classId: string; subjectId: string }[];
  studentRows: (typeof students.$inferSelect)[];
  base: string;
};

function StepNav({ step, base, nextLabel }: { step: SetupStep; base: string; nextLabel?: string }) {
  const { previous, next } = neighborSteps(step);
  return (
    <div className="wizard-nav">
      {previous ? <Link className="btn btn-secondary" href={`${base}&step=${previous}`}><ArrowRight size={16} />السابق</Link> : <span />}
      {next ? <Link className="btn btn-primary" href={`${base}&step=${next}`}>{nextLabel ?? "التالي"}<ArrowLeft size={16} /></Link> : null}
    </div>
  );
}

export function SetupProfile({ profile, teacherRows, user, base }: Ctx) {
  return (
    <div className="stack">
      <section className="card">
        <div className="card-title"><h2>اختيار المعلم</h2></div>
        <form method="get" className="inline-form">
          <input type="hidden" name="step" value="profile" />
          <div className="field"><label htmlFor="teacherId">المعلم</label><select className="select" id="teacherId" name="teacherId" defaultValue={profile.id}>{teacherRows.map((teacher) => <option value={teacher.id} key={teacher.id}>{teacher.name}</option>)}</select></div>
          <button className="btn btn-secondary" type="submit">فتح بيانات المعلم</button>
        </form>
        <div className="divider" />
        <form action={addTeacherAction} className="inline-form">
          <input type="hidden" name="teacherId" value={profile.id} />
          <div className="field"><label htmlFor="newTeacherName">إضافة معلم جديد</label><input className="input" id="newTeacherName" name="name" placeholder="اسم المعلم الرباعي" required /></div>
          <button className="btn btn-primary" type="submit">إضافة المعلم</button>
        </form>
      </section>

      <section className="card">
        <div className="card-title"><h2>بيانات المعلم والمدرسة</h2></div>
        <form action={saveProfileAction} className="form-grid">
          <input type="hidden" name="teacherId" value={profile.id} />
          <div className="form-row">
            <div className="field"><label>اسم المعلم</label><input className="input" value={profile.name} readOnly /></div>
            <div className="field"><label>البريد الإلكتروني</label><input className="input" dir="ltr" value={user.email} readOnly /></div>
          </div>
          <div className="form-row">
            <div className="field"><label htmlFor="schoolName">اسم المدرسة</label><input className="input" id="schoolName" name="schoolName" defaultValue={profile.schoolName} placeholder="مثال: ذكور المنصور الأساسية" required /></div>
            <div className="field"><label htmlFor="schoolNationalId">الرقم الوطني للمدرسة</label><input className="input" id="schoolNationalId" name="schoolNationalId" defaultValue={profile.schoolNationalId} required /></div>
          </div>
          <div className="form-row">
            <div className="field"><label htmlFor="directorate">مديرية التربية والتعليم</label><input className="input" id="directorate" name="directorate" defaultValue={profile.directorate ?? "يطا"} required /></div>
            <div className="field"><label htmlFor="academicYear">العام الدراسي</label><input className="input" id="academicYear" name="academicYear" defaultValue={profile.academicYear ?? "2026/2027"} dir="ltr" required /></div>
          </div>
          <button className="btn btn-primary" type="submit"><Save size={18} />حفظ البيانات</button>
        </form>
      </section>
      <StepNav step="profile" base={base} />
    </div>
  );
}

export function SetupSubjects({ profile, subjectRows, base }: Ctx) {
  return (
    <div className="stack">
      <section className="card">
        <div className="card-title"><div><h2>إضافة المواد</h2><span className="cert-hint">اختر من الأزرار أو اكتب عدة مواد دفعة واحدة.</span></div></div>
        <SubjectsQuickAdd teacherId={profile.id} existing={subjectRows.map((subject) => subject.name)} />
      </section>
      <section className="card">
        <div className="card-title"><div><h2>موادي ({subjectRows.length})</h2><span className="cert-hint">يمكنك تعديل اسم أي مادة أو حذفها.</span></div></div>
        <div className="subject-list">
          {subjectRows.length ? subjectRows.map((subject) => (
            <div className="subject-item" key={subject.id}>
              <form action={updateSubjectAction} className="inline-form subject-edit-form">
                <input type="hidden" name="teacherId" value={profile.id} /><input type="hidden" name="subjectId" value={subject.id} />
                <div className="field"><label htmlFor={`subject-${subject.id}`}>اسم المادة</label><input className="input" id={`subject-${subject.id}`} name="name" defaultValue={subject.name} required /></div>
                <button className="btn btn-secondary btn-small" type="submit"><Save size={15} />حفظ الاسم</button>
              </form>
              <DeleteSubjectButton action={deleteSubjectAction} subjectId={subject.id} subjectName={subject.name} teacherId={profile.id} />
            </div>
          )) : <span style={{ color: "var(--muted)" }}>لم تضف مواد بعد.</span>}
        </div>
      </section>
      <StepNav step="subjects" base={base} />
    </div>
  );
}

export function SetupClasses({ profile, classRows, base }: Ctx) {
  return (
    <div className="stack">
      <section className="card">
        <div className="card-title"><div><h2>إضافة الصفوف</h2><span className="cert-hint">اختر الصفوف والشعب فتُنشأ كل التركيبات دفعة واحدة.</span></div></div>
        <ClassesGenerator teacherId={profile.id} existing={classRows.map((item) => item.name)} />
      </section>
      <section className="card">
        <div className="card-title"><div><h2>صفوفي ({classRows.length})</h2><span className="cert-hint">يمكن تغيير نوع الدفتر لأي صف أو حذفه.</span></div></div>
        <div className="class-stage-list">
          {classRows.length ? classRows.map((schoolClass) => (
            <div className="class-stage-item" key={schoolClass.id}>
              <strong>{schoolClass.name}</strong>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <form action={updateClassStageAction} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input type="hidden" name="teacherId" value={profile.id} /><input type="hidden" name="classId" value={schoolClass.id} />
                  <select className="select" name="stage" defaultValue={schoolClass.stage} aria-label={`نوع دفتر العلامات لصف ${schoolClass.name}`}>
                    <option value="basic">المرحلة الأساسية (1–4)</option>
                    <option value="upper">المرحلة من الخامس فما فوق</option>
                  </select>
                  <button className="btn btn-secondary btn-small" type="submit">حفظ</button>
                </form>
                <DeleteClassButton action={deleteClassAction} classId={schoolClass.id} className={schoolClass.name} teacherId={profile.id} />
              </div>
            </div>
          )) : <span style={{ color: "var(--muted)" }}>لم تضف صفوفًا بعد.</span>}
        </div>
      </section>
      <StepNav step="classes" base={base} />
    </div>
  );
}

export function SetupLink({ profile, classRows, subjectRows, assignmentRows, base }: Ctx) {
  const ready = classRows.length > 0 && subjectRows.length > 0;
  return (
    <div className="stack">
      <section className="card">
        <div className="card-title"><div><h2>ربط المواد بالصفوف</h2><span className="cert-hint">جدول واحد لكل الصفوف والمواد، ويُحفظ بضغطة واحدة.</span></div></div>
        {ready ? (
          <AssignmentMatrix
            key={assignmentRows.map((row) => `${row.classId}:${row.subjectId}`).sort().join("|")}
            teacherId={profile.id}
            classes={classRows.map((item) => ({ id: item.id, name: item.name }))}
            subjects={subjectRows.map((item) => ({ id: item.id, name: item.name }))}
            links={assignmentRows.map((row) => `${row.classId}:${row.subjectId}`)}
          />
        ) : (
          <div className="empty-state">
            أضف {subjectRows.length ? "" : "المواد "}{!subjectRows.length && !classRows.length ? "و" : ""}{classRows.length ? "" : "الصفوف "}أولًا.
            <div style={{ marginTop: 12, display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
              {!subjectRows.length ? <Link className="btn btn-secondary" href={`${base}&step=subjects`}>إضافة المواد</Link> : null}
              {!classRows.length ? <Link className="btn btn-secondary" href={`${base}&step=classes`}>إضافة الصفوف</Link> : null}
            </div>
          </div>
        )}
      </section>
      <StepNav step="link" base={base} />
    </div>
  );
}

export function SetupStudents({ profile, classRows, studentRows, base, activeClassId }: Ctx & { activeClassId?: string }) {
  const counts = new Map<string, number>();
  studentRows.forEach((student) => counts.set(student.classId, (counts.get(student.classId) ?? 0) + 1));
  const active = classRows.find((item) => item.id === activeClassId) ?? classRows[0];
  const roster = active ? studentRows.filter((student) => student.classId === active.id) : [];

  if (!classRows.length) {
    return (
      <div className="stack">
        <SchoolImportCard />
        <section className="card"><div className="empty-state">أضف الصفوف أولًا، ثم أضف طلاب كل صف.<div style={{ marginTop: 12 }}><Link className="btn btn-secondary" href={`${base}&step=classes`}>إضافة الصفوف</Link></div></div></section>
        <StepNav step="students" base={base} />
      </div>
    );
  }

  return (
    <div className="stack">
      <SchoolImportCard />
      <section className="card">
        <div className="card-title"><div><h2>لصق طلاب عدة صفوف دفعة واحدة</h2><span className="cert-hint">الصق عمودين من إكسل (الاسم، الصف). يُضاف الطلاب إلى القوائم الحالية دون استبدالها.</span></div></div>
        <RosterBulkPaste teacherId={profile.id} classes={classRows.map((item) => ({ name: item.name, studentsCount: counts.get(item.id) ?? 0 }))} />
      </section>

      <section className="card">
        <div className="card-title"><div><h2>قائمة صف واحد</h2><span className="cert-hint">تعديل كامل لقائمة الصف المختار: الصقها أو عدّلها ثم احفظ. الحد الأعلى {MAX_STUDENTS_PER_CLASS} طالبًا.</span></div></div>
        <nav className="cert-class-tabs" aria-label="اختيار الصف">
          {classRows.map((item) => (
            <Link key={item.id} className={`cert-chip${active?.id === item.id ? " active" : ""}`} href={`${base}&step=students&class=${item.id}`}>{item.name} ({counts.get(item.id) ?? 0})</Link>
          ))}
        </nav>
        {active ? (
          <form action={syncRosterAction} className="form-grid" key={active.id}>
            <input type="hidden" name="teacherId" value={profile.id} />
            <input type="hidden" name="classId" value={active.id} />
            <div className="field">
              <label htmlFor="roster-text">طلاب {active.name} ({roster.length})</label>
              <textarea className="textarea" id="roster-text" name="names" rows={12} defaultValue={roster.map((student) => student.name).join("\n")} placeholder={"أحمد محمد محمود علي\nخالد يوسف حسن سالم\n..."} />
            </div>
            <button className="btn btn-primary" type="submit"><Save size={17} />حفظ قائمة {active.name}</button>
          </form>
        ) : null}
      </section>
      <StepNav step="students" base={base} />
    </div>
  );
}

export function SetupReview({ profile, classRows, subjectRows, assignmentRows, studentRows, base }: Ctx) {
  const studentCount = new Map<string, number>();
  studentRows.forEach((student) => studentCount.set(student.classId, (studentCount.get(student.classId) ?? 0) + 1));
  const subjectCount = new Map<string, number>();
  assignmentRows.forEach((row) => subjectCount.set(row.classId, (subjectCount.get(row.classId) ?? 0) + 1));
  const linkedSubjects = new Set(assignmentRows.map((row) => row.subjectId));
  const lonelySubjects = subjectRows.filter((subject) => !linkedSubjects.has(subject.id));
  const incomplete = classRows.filter((item) => !subjectCount.get(item.id) || !studentCount.get(item.id));
  const profileOk = Boolean(profile.schoolName && profile.schoolNationalId);
  const ready = profileOk && classRows.length > 0 && incomplete.length === 0 && assignmentRows.length > 0;

  return (
    <div className="stack">
      <section className="card">
        <div className="card-title"><div><h2>{ready ? "الدفتر جاهز للطباعة" : "راجع النواقص قبل الطباعة"}</h2><span className="cert-hint">ملخص ما أدخلته لكل صف.</span></div>{ready ? <CheckCircle2 color="var(--green)" /> : <AlertTriangle color="var(--gold)" />}</div>
        <div className="register-summary">
          <div><span>المواد</span><strong>{subjectRows.length}</strong></div>
          <div><span>الصفوف</span><strong>{classRows.length}</strong></div>
          <div><span>الربط</span><strong>{assignmentRows.length}</strong></div>
          <div><span>الطلاب</span><strong>{studentRows.length}</strong></div>
        </div>
        {!profileOk ? <div className="alert alert-error" style={{ marginTop: 14 }}>بيانات المدرسة ناقصة (الاسم أو الرقم الوطني). <Link href={`${base}&step=profile`}><u>أكملها</u></Link></div> : null}
        {lonelySubjects.length ? <div className="print-note" style={{ marginTop: 14 }}>مواد غير مربوطة بأي صف: {lonelySubjects.map((subject) => subject.name).join("، ")}. <Link href={`${base}&step=link`}><u>اربطها</u></Link></div> : null}

        <div className="data-table-wrap" style={{ marginTop: 16 }}>
          <table className="data-table">
            <thead><tr><th>الصف</th><th>المواد المربوطة</th><th>الطلاب</th><th>الحالة</th></tr></thead>
            <tbody>
              {classRows.map((item) => {
                const subjectsN = subjectCount.get(item.id) ?? 0;
                const studentsN = studentCount.get(item.id) ?? 0;
                return (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong></td>
                    <td>{subjectsN || <Link href={`${base}&step=link`} style={{ color: "var(--red)" }}>لا مواد</Link>}</td>
                    <td>{studentsN || <Link href={`${base}&step=students&class=${item.id}`} style={{ color: "var(--red)" }}>لا طلاب</Link>}</td>
                    <td>{subjectsN && studentsN ? <span className="badge">جاهز</span> : <span className="badge badge-gold">ناقص</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="print-actions" style={{ marginTop: 18 }}>
          <Link className="btn btn-primary" href="/gradebooks"><BookOpenCheck size={18} />طباعة دفتر العلامات</Link>
          <Link className="btn btn-secondary" href={`/certificates?teacherId=${profile.id}&tab=students`}><Award size={18} />إنشاء شهادات التقدير</Link>
        </div>
      </section>
      <StepNav step="review" base={base} />
    </div>
  );
}
