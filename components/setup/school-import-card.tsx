"use client";

import { CheckCircle2, FileSpreadsheet, ScanSearch, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

type Summary = {
  teachers: { name: string; classes: string[]; isNew: boolean }[];
  classes: { name: string; stage: "basic" | "upper"; count: number }[];
  totals: { teachers: number; newTeachers: number; classes: number; students: number };
};
type Done = { teachersCreated: number; teachersExisting: number; classesCreated: number; studentsAdded: number };

export function SchoolImportCard() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [done, setDone] = useState<Done | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"" | "preview" | "commit">("");

  async function send(mode: "preview" | "commit") {
    if (!file) return;
    setBusy(mode);
    setError("");
    try {
      const data = new FormData();
      data.set("file", file);
      data.set("mode", mode);
      const response = await fetch("/api/school-import", { method: "POST", body: data });
      const payload = (await response.json().catch(() => null)) as { ok?: boolean; message?: string; summary?: Summary; result?: Done; warnings?: string[] } | null;
      if (!response.ok || !payload?.ok) {
        setError(payload?.message ?? "تعذر معالجة الملف.");
        if (mode === "preview") setSummary(null);
        return;
      }
      setWarnings(payload.warnings ?? []);
      if (mode === "preview") {
        setSummary(payload.summary ?? null);
        setDone(null);
      } else {
        setDone(payload.result ?? null);
        setSummary(null);
        setFile(null);
        if (input.current) input.current.value = "";
        router.refresh();
      }
    } catch {
      setError("حدث خطأ غير متوقع أثناء رفع الملف.");
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="card" aria-labelledby="school-import-title">
      <div className="card-title">
        <div>
          <h2 id="school-import-title">استيراد المدرسة كاملة من ملف إكسل</h2>
          <span className="cert-hint">ورقة للطلاب وصفوفهم، وورقة للمعلمين وصفوفهم. تُنشأ ملفات المعلمين وصفوفهم وطلابهم دفعة واحدة.</span>
        </div>
      </div>

      <div className="cert-steps">
        <a className="cert-step" href="/api/school-import/template" download>
          <FileSpreadsheet size={26} />
          <span><b>1. حمّل النموذج</b><small>ورقة الطلاب وورقة المعلمين وتعليمات</small></span>
        </a>
        <div className="cert-step cert-step-static"><span className="cert-step-number">2</span><span><b>املأ الورقتين</b><small>اسم الطالب + صفه، واسم المعلم + صفوفه في خلايا منفصلة</small></span></div>
        <div className="cert-step cert-step-static"><span className="cert-step-number">3</span><span><b>افحص ثم اعتمد</b><small>ترى ملخصًا كاملًا قبل أي حفظ</small></span></div>
      </div>

      <div className="form-grid" style={{ marginTop: 14 }}>
        <div className="field">
          <label htmlFor="school-file">ملف المدرسة (.xlsx)</label>
          <input
            ref={input}
            className="input"
            id="school-file"
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setSummary(null);
              setDone(null);
              setError("");
            }}
          />
        </div>
        <div className="print-actions">
          <button className="btn btn-secondary" type="button" disabled={!file || busy !== ""} onClick={() => send("preview")}><ScanSearch size={17} />{busy === "preview" ? "جارٍ الفحص..." : "فحص الملف"}</button>
          {summary ? <button className="btn btn-primary" type="button" disabled={busy !== ""} onClick={() => send("commit")}><Upload size={17} />{busy === "commit" ? "جارٍ الحفظ..." : "اعتماد الاستيراد"}</button> : null}
        </div>
      </div>

      {error ? <div className="alert alert-error" role="alert" style={{ marginTop: 12 }}>{error}</div> : null}
      {warnings.length ? <div className="print-note" style={{ marginTop: 12 }}><strong>ملاحظات:</strong><ul style={{ margin: "6px 0 0", paddingInlineStart: 18 }}>{warnings.map((item) => <li key={item}>{item}</li>)}</ul></div> : null}

      {summary ? (
        <div style={{ marginTop: 16 }}>
          <div className="register-summary">
            <div><span>المعلمون</span><strong>{summary.totals.teachers}</strong><small className="table-subtext">{summary.totals.newTeachers} جديد</small></div>
            <div><span>الصفوف</span><strong>{summary.totals.classes}</strong></div>
            <div><span>الطلاب</span><strong>{summary.totals.students}</strong></div>
            <div><span>الحفظ</span><strong style={{ fontSize: ".9rem" }}>إضافة فقط، دون حذف</strong></div>
          </div>
          <div className="data-table-wrap" style={{ marginTop: 14 }}>
            <table className="data-table">
              <thead><tr><th>المعلم</th><th>صفوفه</th><th>الحالة</th></tr></thead>
              <tbody>{summary.teachers.map((teacher) => (
                <tr key={teacher.name}><td><strong>{teacher.name}</strong></td><td>{teacher.classes.join("، ")}</td><td>{teacher.isNew ? <span className="badge badge-gold">سيُنشأ</span> : <span className="badge">موجود</span>}</td></tr>
              ))}</tbody>
            </table>
          </div>
          <div className="cert-chip-row" style={{ marginTop: 12 }}>
            {summary.classes.map((item) => <span className="cert-chip" key={item.name}>{item.name} ({item.count})<small>{item.stage === "basic" ? "أساسي 1–4" : "5 فما فوق"}</small></span>)}
          </div>
        </div>
      ) : null}

      {done ? (
        <div className="alert alert-success" role="status" style={{ marginTop: 14 }}>
          <CheckCircle2 size={18} style={{ verticalAlign: "middle", marginInlineEnd: 6 }} />
          تم الاستيراد: {done.teachersCreated} معلم جديد ({done.teachersExisting} موجود)، {done.classesCreated} صف جديد، {done.studentsAdded} طالب.
          <div style={{ marginTop: 10 }}><Link className="btn btn-primary btn-small" href="/setup/school">الخطوة التالية: اختيار مواد كل معلم</Link></div>
        </div>
      ) : null}
    </section>
  );
}
