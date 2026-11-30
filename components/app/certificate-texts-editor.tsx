"use client";

import { RotateCcw, Save } from "lucide-react";
import { useMemo, useRef, useState, useTransition } from "react";
import { saveCertificateTextsAction } from "@/app/certificate-actions";
import { CertificateThumb } from "@/components/app/certificate-thumb";
import { CertificateView, type CertificateBranding } from "@/components/print/certificate-view";
import {
  AWARD_TYPES,
  DEFAULT_TEXTS,
  TEXT_FIELDS,
  TEXT_PLACEHOLDERS,
  type CertificateDesign,
  type CertificateStage,
  type CertificateTexts,
  type Gender,
  type TextKey,
} from "@/lib/certificates";

type Sample = { teacherName: string; managerName: string; academicYear: string };

export function CertificateTextsEditor({
  teacherId,
  initialTexts,
  branding,
  designs,
  sample,
  defaultGender,
}: {
  teacherId: string;
  initialTexts: CertificateTexts;
  branding: CertificateBranding;
  designs: Record<CertificateStage, CertificateDesign>;
  sample: Sample;
  defaultGender: Gender;
}) {
  const [texts, setTexts] = useState<CertificateTexts>(initialTexts);
  const [stage, setStage] = useState<CertificateStage>("formal");
  const [gender, setGender] = useState<Gender>(defaultGender);
  const [awardType, setAwardType] = useState("excellence");
  const [focused, setFocused] = useState<TextKey>("body");
  const [status, setStatus] = useState("");
  const [pending, startTransition] = useTransition();
  const inputs = useRef<Partial<Record<TextKey, HTMLInputElement | HTMLTextAreaElement | null>>>({});

  const dirty = useMemo(() => JSON.stringify(texts) !== JSON.stringify(initialTexts), [texts, initialTexts]);

  function setField(key: TextKey, value: string) {
    setStatus("");
    setTexts((current) => ({ ...current, [stage]: { ...current[stage], [key]: value } }));
  }

  function insertToken(token: string) {
    const element = inputs.current[focused];
    const value = texts[stage][focused];
    const start = element?.selectionStart ?? value.length;
    const end = element?.selectionEnd ?? value.length;
    setField(focused, `${value.slice(0, start)}${token}${value.slice(end)}`);
    requestAnimationFrame(() => {
      element?.focus();
      element?.setSelectionRange(start + token.length, start + token.length);
    });
  }

  function save() {
    const data = new FormData();
    data.set("teacherId", teacherId);
    data.set("texts", JSON.stringify(texts));
    startTransition(async () => {
      try {
        await saveCertificateTextsAction(data);
        setStatus("تم حفظ العبارات ✓ وستظهر في كل الشهادات عند الطباعة.");
      } catch (problem) {
        setStatus(problem instanceof Error ? problem.message : "تعذر الحفظ.");
      }
    });
  }

  const female = gender === "female";
  const previewData = {
    ...sample,
    studentName: female ? "سارة محمود حسن" : "محمد أحمد علي",
    className: stage === "kids" ? "الثالث أ" : "السادس ب",
    awardType,
    gender,
  };

  return (
    <div className="cert-texts-editor">
      <div className="cert-texts-toolbar">
        <div className="cert-chip-row" role="tablist" aria-label="المرحلة">
          <button type="button" className={`cert-chip${stage === "formal" ? " active" : ""}`} onClick={() => setStage("formal")}>الشهادة الرسمية (5+)</button>
          <button type="button" className={`cert-chip${stage === "kids" ? " active" : ""}`} onClick={() => setStage("kids")}>شهادة الأطفال (1–4)</button>
        </div>
        <label className="cert-texts-preview-opt">
          معاينة لـ
          <select className="cert-inline-select" value={gender} onChange={(event) => setGender(event.target.value as Gender)}>
            <option value="male">طالب</option>
            <option value="female">طالبة</option>
          </select>
          <select className="cert-inline-select" value={awardType} onChange={(event) => setAwardType(event.target.value)}>
            {AWARD_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
          </select>
        </label>
      </div>

      <div className="cert-texts-grid">
        <div className="form-grid">
          {TEXT_FIELDS.map((field) => (
            <div className="field" key={field.key}>
              <label htmlFor={`txt-${field.key}`}>{field.label}</label>
              {field.multiline ? (
                <textarea
                  id={`txt-${field.key}`}
                  className="input cert-text-input"
                  rows={2}
                  maxLength={400}
                  value={texts[stage][field.key]}
                  ref={(element) => { inputs.current[field.key] = element; }}
                  onFocus={() => setFocused(field.key)}
                  onChange={(event) => setField(field.key, event.target.value)}
                />
              ) : (
                <input
                  id={`txt-${field.key}`}
                  className="input"
                  maxLength={400}
                  value={texts[stage][field.key]}
                  ref={(element) => { inputs.current[field.key] = element; }}
                  onFocus={() => setFocused(field.key)}
                  onChange={(event) => setField(field.key, event.target.value)}
                />
              )}
            </div>
          ))}
        </div>

        <div className="cert-texts-side">
          <CertificateThumb>
            <CertificateView data={previewData} branding={{ ...branding, texts }} design={designs[stage]} />
          </CertificateThumb>
          <div className="cert-tokens">
            <span className="cert-group-label">إدراج متغير في الخانة المحددة ({TEXT_FIELDS.find((f) => f.key === focused)?.label})</span>
            <div className="cert-chip-row">
              {TEXT_PLACEHOLDERS.map((item) => (
                <button key={item.token} type="button" className="cert-chip cert-token" title={item.help} onClick={() => insertToken(item.token === "{مذكر/مؤنث}" ? "{له/لها}" : item.token)}>
                  {item.token}
                </button>
              ))}
            </div>
            <ul className="cert-hint cert-token-help">
              <li><b>{"{الصف}"}</b> و<b>{"{العام}"}</b> و<b>{"{السبب}"}</b> تُملأ تلقائيًا لكل طالب.</li>
              <li><b>{"{كلمة للطالب/كلمة للطالبة}"}</b> تختار الكلمة حسب الجنس، مثل {"{لتفوقه/لتفوقها}"}.</li>
              <li>اترك الخانة فارغة لإخفاء السطر من الشهادة.</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="print-actions">
        <button className="btn btn-primary" type="button" onClick={save} disabled={pending || !dirty}><Save size={18} />{pending ? "جارٍ الحفظ..." : "حفظ العبارات"}</button>
        <button className="btn btn-secondary" type="button" onClick={() => { setTexts((current) => ({ ...current, [stage]: { ...DEFAULT_TEXTS[stage] } })); setStatus(""); }}>
          <RotateCcw size={16} />استعادة العبارات الأصلية لهذه المرحلة
        </button>
        {status ? <span className="alert alert-success" role="status" style={{ margin: 0 }}>{status}</span> : dirty ? <span className="cert-hint">لديك تعديلات غير محفوظة.</span> : null}
      </div>
    </div>
  );
}
