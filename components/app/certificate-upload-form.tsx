"use client";

import { FileSpreadsheet, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AWARD_TYPES, type Gender } from "@/lib/certificates";

export function CertificateUploadForm({ teacherId, academicYear, defaultGender }: { teacherId: string; academicYear: string; defaultGender: Gender }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    data.set("teacherId", teacherId);
    setPending(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/certificates", { method: "POST", body: data });
      const payload = (await response.json().catch(() => null)) as { ok?: boolean; message?: string; count?: number; skipped?: number; classes?: string[] } | null;
      if (!response.ok || !payload?.ok) {
        setError(payload?.message ?? "تعذر إنشاء الشهادات من ملف الإكسل.");
        return;
      }
      const skipped = payload.skipped ? ` (تم تجاوز ${payload.skipped} سطرًا ناقص البيانات)` : "";
      setMessage(`تم إنشاء ${payload.count} شهادة لـ ${payload.classes?.length ?? 0} صف${skipped}.`);
      form.reset();
      router.refresh();
    } catch {
      setError("حدث خطأ غير متوقع أثناء رفع الملف.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="form-grid" onSubmit={onSubmit}>
      <div className="cert-steps">
        <a className="cert-step" href={`/api/certificates/template?teacherId=${teacherId}`} download>
          <FileSpreadsheet size={26} />
          <span><b>1. حمّل نموذج الإكسل</b><small>جاهز بالأعمدة والقوائم المنسدلة وورقة تعليمات</small></span>
        </a>
        <div className="cert-step cert-step-static">
          <span className="cert-step-number">2</span>
          <span><b>املأ الأسماء</b><small>اسم الطالب، الصف، مربي الصف، مدير المدرسة</small></span>
        </div>
        <div className="cert-step cert-step-static">
          <span className="cert-step-number">3</span>
          <span><b>ارفع الملف هنا</b><small>تُنشأ الشهادات وتصنَّف حسب الصف تلقائيًا</small></span>
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor="certificate-file">ملف الإكسل المعبّأ (.xlsx)</label>
          <input className="input" id="certificate-file" name="file" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" required />
        </div>
        <div className="field">
          <label htmlFor="certificate-academic-year">العام الدراسي</label>
          <input className="input" id="certificate-academic-year" name="academicYear" dir="ltr" defaultValue={academicYear} />
        </div>
      </div>
      <div className="form-row">
        <div className="field">
          <label htmlFor="certificate-type">نوع الشهادة للأسطر التي لم يُحدَّد نوعها</label>
          <select className="input" id="certificate-type" name="awardType" defaultValue="excellence">
            {AWARD_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="certificate-gender">الجنس للأسطر التي لم يُحدَّد جنسها</label>
          <select className="input" id="certificate-gender" name="gender" defaultValue={defaultGender}>
            <option value="male">ذكر</option>
            <option value="female">أنثى</option>
          </select>
        </div>
      </div>
      <label className="check-option">
        <input type="checkbox" name="replace" />
        استبدال الشهادات السابقة للصفوف الموجودة في الملف (بدل إضافتها فوقها)
      </label>
      <div className="print-actions">
        <button className="btn btn-primary" disabled={pending} type="submit">
          <Upload size={18} />{pending ? "جارٍ رفع الملف وإنشاء الشهادات..." : "رفع الملف وإنشاء الشهادات"}
        </button>
      </div>
      {error ? <div className="alert alert-error" role="alert">{error}</div> : null}
      {message ? <div className="alert alert-success" role="status">{message}</div> : null}
    </form>
  );
}
