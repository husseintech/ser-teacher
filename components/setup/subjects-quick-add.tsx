"use client";

import { BookPlus, Check } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { addSubjectsBulkAction } from "@/app/setup-actions";
import { initialActionState } from "@/lib/action-state";
import { COMMON_SUBJECTS, splitList } from "@/lib/setup-helpers";

export function SubjectsQuickAdd({ teacherId, existing }: { teacherId: string; existing: string[] }) {
  const [state, action, pending] = useActionState(addSubjectsBulkAction, initialActionState);
  const [text, setText] = useState("");
  const chosen = new Set(splitList(text));
  const taken = new Set(existing);

  useEffect(() => {
    if (state.ok) setText("");
  }, [state]);

  function toggle(name: string) {
    const list = splitList(text);
    setText((list.includes(name) ? list.filter((item) => item !== name) : [...list, name]).join("\n"));
  }

  return (
    <form action={action} className="form-grid">
      <input type="hidden" name="teacherId" value={teacherId} />
      <div>
        <span className="cert-group-label">اضغط على المواد التي تدرّسها</span>
        <div className="cert-chip-row">
          {COMMON_SUBJECTS.map((name) => {
            const done = taken.has(name);
            return (
              <button key={name} type="button" disabled={done} className={`cert-chip${chosen.has(name) ? " active" : ""}`} onClick={() => toggle(name)} aria-pressed={chosen.has(name)}>
                {done || chosen.has(name) ? <Check size={14} /> : null}{name}
              </button>
            );
          })}
        </div>
      </div>
      <div className="field">
        <label htmlFor="subjects-text">أو اكتب موادًا أخرى (سطر لكل مادة، أو افصل بفاصلة)</label>
        <textarea className="textarea" id="subjects-text" name="names" rows={4} value={text} onChange={(event) => setText(event.target.value)} placeholder={"اللغة العربية\nالرياضيات\nالعلوم والحياة"} />
        <span className="cert-hint">{chosen.size ? `${chosen.size} مادة ستُضاف` : "المواد الموجودة تُتجاهل تلقائيًا."}</span>
      </div>
      <div className="print-actions">
        <button className="btn btn-primary" type="submit" disabled={pending || !chosen.size}><BookPlus size={17} />{pending ? "جارٍ الحفظ..." : `إضافة ${chosen.size || ""} مادة`}</button>
      </div>
      {state.message ? <div className={`alert ${state.ok ? "alert-success" : "alert-error"}`} role="status">{state.message}</div> : null}
    </form>
  );
}
