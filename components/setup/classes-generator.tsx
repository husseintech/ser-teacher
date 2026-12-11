"use client";

import { GraduationCap } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { addClassesBulkAction } from "@/app/setup-actions";
import { initialActionState } from "@/lib/action-state";
import { buildClassNames, GRADE_NAMES, SECTION_LETTERS, splitList, stageForClassName } from "@/lib/setup-helpers";

export function ClassesGenerator({ teacherId, existing }: { teacherId: string; existing: string[] }) {
  const [state, action, pending] = useActionState(addClassesBulkAction, initialActionState);
  const [grades, setGrades] = useState<number[]>([]);
  const [sections, setSections] = useState<string[]>([]);
  const [extra, setExtra] = useState("");
  const [stage, setStage] = useState("auto");

  useEffect(() => {
    if (state.ok) {
      setGrades([]);
      setSections([]);
      setExtra("");
    }
  }, [state]);

  const names = [...new Set([...buildClassNames(grades, sections), ...splitList(extra, 1, 60)])];
  const taken = new Set(existing);
  const stageOf = (name: string) => (stage === "basic" || stage === "upper" ? stage : stageForClassName(name));
  const flip = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);

  return (
    <form action={action} className="form-grid">
      <input type="hidden" name="teacherId" value={teacherId} />
      <input type="hidden" name="names" value={names.join("\n")} />
      <input type="hidden" name="stage" value={stage} />

      <div>
        <span className="cert-group-label">1. اختر الصفوف التي تدرّسها</span>
        <div className="cert-chip-row">
          {GRADE_NAMES.map((label, index) => (
            <button key={label} type="button" className={`cert-chip${grades.includes(index + 1) ? " active" : ""}`} aria-pressed={grades.includes(index + 1)} onClick={() => setGrades(flip(grades, index + 1))}>{label}</button>
          ))}
        </div>
      </div>

      <div>
        <span className="cert-group-label">2. اختر الشعب (اتركها فارغة إن لم تكن هناك شعب)</span>
        <div className="cert-chip-row">
          {SECTION_LETTERS.map((letter) => (
            <button key={letter} type="button" className={`cert-chip${sections.includes(letter) ? " active" : ""}`} aria-pressed={sections.includes(letter)} onClick={() => setSections(flip(sections, letter))}>{letter}</button>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="classes-extra">صفوف أخرى بأسماء خاصة (اختياري، سطر لكل صف)</label>
        <textarea className="textarea" id="classes-extra" rows={2} value={extra} onChange={(event) => setExtra(event.target.value)} placeholder="مثال: التاسع ج" />
      </div>

      <div className="field">
        <label htmlFor="classes-stage">نوع دفتر العلامات</label>
        <select className="select" id="classes-stage" value={stage} onChange={(event) => setStage(event.target.value)}>
          <option value="auto">تلقائي حسب رقم الصف (1–4 أساسي، والباقي من الخامس فما فوق)</option>
          <option value="basic">المرحلة الأساسية (1–4) لكل ما سأضيفه</option>
          <option value="upper">من الخامس فما فوق لكل ما سأضيفه</option>
        </select>
      </div>

      {names.length ? (
        <div className="wizard-preview">
          <span className="cert-group-label">ستُضاف {names.filter((name) => !taken.has(name)).length} صفًا</span>
          <div className="cert-chip-row">
            {names.map((name) => (
              <span key={name} className={`cert-chip${taken.has(name) ? " is-muted" : ""}`}>
                {name}<small>{taken.has(name) ? "موجود" : stageOf(name) === "basic" ? "أساسي" : "5+"}</small>
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <div className="print-actions">
        <button className="btn btn-primary" type="submit" disabled={pending || !names.length}><GraduationCap size={17} />{pending ? "جارٍ الحفظ..." : "إضافة الصفوف"}</button>
      </div>
      {state.message ? <div className={`alert ${state.ok ? "alert-success" : "alert-error"}`} role="status">{state.message}</div> : null}
    </form>
  );
}
