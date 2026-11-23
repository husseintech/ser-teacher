"use client";

import { Award } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function CertificateUploadForm({ teacherId }: { teacherId: string }) {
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
      const payload = (await response.json().catch(() => null)) as { ok?: boolean; message?: string; created?: unknown[] } | null;
      if (!response.ok || !payload?.ok) {
        setError(payload?.message ?? "تعذر إنشاء الشهادات من ملف الإكسل.");
        return;
      }
      setMessage(`تم إنشاء ${payload.created?.length ?? 0} شهادة تقدير بنجاح.`);
      form.reset();
      router.refresh();
    } catch {
      setError("حدث خطأ غير متوقع أثناء إنشاء الشهادات.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="form-grid" onSubmit={onSubmit}>
      <div className="form-row">
        <div className="field">
          <label htmlFor="certificate-file">ملف إكسل (بيانات الشهادات)</label>
          <input className="input" id="certificate-file" name="file" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" required />
        </div>
        <div className="field">
          <label htmlFor="certificate-academic-year">العام الدراسي</label>
          <input className="input" id="certificate-academic-year" name="academicYear" dir="ltr" defaultValue="2026/2027" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="certificate-reason">سبب التقدير (اختياري)</label>
        <input className="input" id="certificate-reason" name="reason" placeholder="مثال: تفوق في الاختبارات" />
      </div>
      <div className="print-actions">
        <button className="btn btn-primary" disabled={pending} type="submit">
          <Award size={18} />{pending ? "جارٍ إنشاء الشهادات..." : "إنشاء الشهادات"}
        </button>
      </div>
      {error ? <div className="alert alert-error" role="alert">{error}</div> : null}
      {message ? <div className="alert alert-success" role="status">{message}</div> : null}
    </form>
  );
}
