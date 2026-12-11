"use client";

import { ClipboardPaste, FileSpreadsheet, Printer, UserPlus, Users } from "lucide-react";
import { useState } from "react";
import { addCertificateAction, addCertificatesFromNamesAction, addCertificatesFromRosterAction } from "@/app/certificate-actions";
import { CertificateUploadForm } from "@/components/app/certificate-upload-form";
import { AWARD_TYPES, type Gender } from "@/lib/certificates";

type Mode = "roster" | "paste" | "single" | "excel";

const MODES: { value: Mode; label: string; icon: typeof Users }[] = [
  { value: "roster", label: "من صفوفي", icon: Users },
  { value: "paste", label: "لصق أسماء", icon: ClipboardPaste },
  { value: "single", label: "طالب واحد", icon: UserPlus },
  { value: "excel", label: "ملف إكسل", icon: FileSpreadsheet },
];

type Props = {
  teacherId: string;
  isAdmin: boolean;
  academicYear: string;
  defaultGender: Gender;
  defaultTeacherName: string;
  defaultManagerName: string;
  classNames: string[];
  rosterClasses: { id: string; name: string; studentsCount: number }[];
  activeClass: string;
};

function TypeAndGender({ prefix, defaultGender }: { prefix: string; defaultGender: Gender }) {
  return (
    <div className="form-row">
      <div className="field">
        <label htmlFor={`${prefix}-type`}>نوع الشهادة</label>
        <select className="input" id={`${prefix}-type`} name="awardType" defaultValue="excellence">
          {AWARD_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor={`${prefix}-gender`}>الجنس</label>
        <select className="input" id={`${prefix}-gender`} name="gender" defaultValue={defaultGender}>
          <option value="male">ذكور</option>
          <option value="female">إناث</option>
        </select>
      </div>
    </div>
  );
}

export function CertificateAddPanel({ teacherId, isAdmin, academicYear, defaultGender, defaultTeacherName, defaultManagerName, classNames, rosterClasses, activeClass }: Props) {
  const modes = isAdmin ? MODES.filter((mode) => mode.value !== "roster") : MODES;
  const [mode, setMode] = useState<Mode>(isAdmin ? "paste" : rosterClasses.length ? "roster" : "paste");
  const classOptions = [...new Set([...classNames, ...rosterClasses.map((item) => item.name)])];

  return (
    <section className="card cert-add-panel" aria-labelledby="cert-add-title">
      <div className="card-title">
        <div>
          <h2 id="cert-add-title">إضافة طلاب</h2>
          <span className="cert-hint">اختر الطريقة الأنسب، وستظهر الشهادات في القائمة المجاورة.</span>
        </div>
      </div>

      <div className="cert-segmented" role="tablist" aria-label="طريقة إضافة الطلاب">
        {modes.map(({ value, label, icon: Icon }) => (
          <button key={value} type="button" role="tab" aria-selected={mode === value} className={`cert-segment${mode === value ? " active" : ""}`} onClick={() => setMode(value)}>
            <Icon size={16} />{label}
          </button>
        ))}
      </div>

      {mode === "roster" ? (
        rosterClasses.length ? (
          <form action={addCertificatesFromRosterAction} className="form-grid">
            <input type="hidden" name="teacherId" value={teacherId} />
            <p className="cert-hint" style={{ margin: 0 }}>ينشئ شهادة لكل طالب في صف أدخلته سابقًا في «بياناتي وصفوفي».</p>
            <div className="field">
              <label htmlFor="roster-class">الصف</label>
              <select className="input" id="roster-class" name="classId" required defaultValue="">
                <option value="" disabled>اختر الصف</option>
                {rosterClasses.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.studentsCount} طالب)</option>)}
              </select>
            </div>
            <TypeAndGender prefix="roster" defaultGender={defaultGender} />
            <button className="btn btn-primary" type="submit"><Users size={17} />إنشاء شهادات الصف</button>
          </form>
        ) : (
          <div className="empty-state" style={{ padding: 18 }}>لا توجد صفوف مسجلة بعد. أضفها من «بياناتي وصفوفي» أو استخدم «لصق أسماء».</div>
        )
      ) : null}

      {mode === "paste" ? (
        <form action={addCertificatesFromNamesAction} className="form-grid">
          <input type="hidden" name="teacherId" value={teacherId} />
          <input type="hidden" name="teacherName" value={defaultTeacherName} />
          <input type="hidden" name="managerName" value={defaultManagerName} />
          <div className="field">
            <label htmlFor="paste-class">الصف</label>
            <input className="input" id="paste-class" name="className" list="cert-class-list" placeholder="مثال: الرابع أ" defaultValue={activeClass} required />
          </div>
          <div className="field">
            <label htmlFor="paste-names">الأسماء (سطر لكل طالب)</label>
            <textarea className="textarea" id="paste-names" name="names" rows={7} required placeholder={"انسخ العمود من إكسل والصقه هنا\nأحمد محمد علي\nخالد يوسف حسن"} />
            <span className="cert-hint">يمكن لصق عمودين (الاسم ثم الصف) من إكسل لإضافة عدة صفوف دفعة واحدة.</span>
          </div>
          <TypeAndGender prefix="paste" defaultGender={defaultGender} />
          <button className="btn btn-primary" type="submit"><ClipboardPaste size={17} />إنشاء الشهادات</button>
        </form>
      ) : null}

      {mode === "single" ? (
        <form action={addCertificateAction} className="form-grid">
          <input type="hidden" name="teacherId" value={teacherId} />
          <div className="field">
            <label htmlFor="one-name">اسم الطالب</label>
            <input className="input" id="one-name" name="studentName" required minLength={2} />
          </div>
          <div className="field">
            <label htmlFor="one-class">الصف</label>
            <input className="input" id="one-class" name="className" required list="cert-class-list" placeholder="مثال: الرابع أ" defaultValue={activeClass} />
          </div>
          <TypeAndGender prefix="one" defaultGender={defaultGender} />
          <div className="form-row">
            <div className="field">
              <label htmlFor="one-teacher">مربي الصف</label>
              <input className="input" id="one-teacher" name="teacherName" defaultValue={defaultTeacherName} />
            </div>
            <div className="field">
              <label htmlFor="one-manager">مدير المدرسة</label>
              <input className="input" id="one-manager" name="managerName" defaultValue={defaultManagerName} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="one-reason">عبارة تقدير خاصة (اختياري)</label>
            <input className="input" id="one-reason" name="reason" maxLength={240} placeholder="مثال: لفوزه بالمركز الأول في مسابقة القراءة" />
          </div>
          <div className="print-actions">
            <button className="btn btn-primary" type="submit" name="intent" value="print"><Printer size={17} />حفظ وطباعة</button>
            <button className="btn btn-secondary" type="submit" name="intent" value="save">حفظ فقط</button>
          </div>
        </form>
      ) : null}

      {mode === "excel" ? <CertificateUploadForm teacherId={teacherId} academicYear={academicYear} defaultGender={defaultGender} /> : null}

      <datalist id="cert-class-list">{classOptions.map((name) => <option key={name} value={name} />)}</datalist>
    </section>
  );
}
