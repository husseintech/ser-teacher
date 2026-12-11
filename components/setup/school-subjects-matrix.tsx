"use client";

import { Link2, Plus, Search } from "lucide-react";
import { Fragment, useActionState, useState } from "react";
import { saveSchoolSubjectsAction } from "@/app/setup-actions";
import { initialActionState } from "@/lib/action-state";
import { COMMON_SUBJECTS } from "@/lib/setup-helpers";

type ClassItem = { id: string; name: string; stage: string };
type Teacher = { id: string; name: string; classes: ClassItem[] };

export function SchoolSubjectsMatrix({ teachers, initialColumns, links }: { teachers: Teacher[]; initialColumns: string[]; links: string[] }) {
  const [state, action, pending] = useActionState(saveSchoolSubjectsAction, initialActionState);
  const [columns, setColumns] = useState<string[]>(initialColumns);
  const [checked, setChecked] = useState<Set<string>>(new Set(links));
  const [filter, setFilter] = useState("");
  const [custom, setCustom] = useState("");
  const initial = new Set(links);
  const key = (classId: string, subject: string) => `${classId}|${subject}`;

  const needle = filter.trim();
  const visible = teachers
    .map((teacher) => ({ ...teacher, classes: teacher.name.includes(needle) ? teacher.classes : teacher.classes.filter((item) => item.name.includes(needle)) }))
    .filter((teacher) => teacher.classes.length);

  const colSet = new Set(columns);
  const additions = [...checked].filter((value) => !initial.has(value)).length;
  const removals = [...initial].filter((value) => !checked.has(value) && colSet.has(value.slice(value.indexOf("|") + 1))).length;

  function toggleMany(keys: string[]) {
    setChecked((current) => {
      const next = new Set(current);
      const allOn = keys.every((value) => next.has(value));
      keys.forEach((value) => (allOn ? next.delete(value) : next.add(value)));
      return next;
    });
  }
  function addColumn(name: string) {
    const value = name.replace(/\s+/g, " ").trim();
    if (value.length < 2 || columns.includes(value)) return;
    setColumns([...columns, value]);
  }

  const visibleClasses = visible.flatMap((teacher) => teacher.classes);
  const addable = COMMON_SUBJECTS.filter((name) => !columns.includes(name));

  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (removals && !window.confirm(`سيُلغى ربط ${removals} مادة بصفوفها. دفاتر العلامات المحفوظة لا تُحذف. هل تريد المتابعة؟`)) event.preventDefault();
      }}
    >
      {columns.map((name) => <input key={name} type="hidden" name="col" value={name} />)}
      {[...checked].filter((value) => colSet.has(value.slice(value.indexOf("|") + 1))).map((value) => <input key={value} type="hidden" name="pair" value={value} />)}

      <div className="form-grid" style={{ marginBottom: 14 }}>
        <div>
          <span className="cert-group-label">مواد المدرسة (أعمدة الجدول) — أضف ما يلزمك</span>
          <div className="cert-chip-row">
            {addable.map((name) => <button key={name} type="button" className="cert-chip" onClick={() => addColumn(name)}><Plus size={14} />{name}</button>)}
          </div>
        </div>
        <div className="form-row">
          <div className="field">
            <label htmlFor="school-custom-subject">مادة أخرى</label>
            <div style={{ display: "flex", gap: 8 }}>
              <input className="input" id="school-custom-subject" value={custom} onChange={(event) => setCustom(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addColumn(custom); setCustom(""); } }} placeholder="اسم المادة" />
              <button className="btn btn-secondary" type="button" onClick={() => { addColumn(custom); setCustom(""); }}>إضافة</button>
            </div>
          </div>
          <div className="field">
            <label htmlFor="school-filter">بحث عن معلم أو صف</label>
            <div style={{ position: "relative" }}>
              <Search size={16} style={{ position: "absolute", insetInlineStart: 12, top: 14, color: "var(--muted)" }} />
              <input className="input" id="school-filter" value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="ابحث..." style={{ paddingInlineStart: 36 }} />
            </div>
          </div>
        </div>
      </div>

      <p className="cert-hint" style={{ marginTop: 0 }}>ضع علامة عند كل مادة يدرّسها المعلم في كل صف. اضغط اسم مادة لتحديد عمودها لكل الظاهر، أو اسم صف لتحديد صفه، أو اسم المعلم لتحديد كل صفوفه.</p>
      <div className="data-table-wrap" style={{ maxHeight: "65vh" }}>
        <table className="data-table matrix-table">
          <thead>
            <tr>
              <th>المعلم / الصف</th>
              {columns.map((name) => (
                <th key={name}><button type="button" className="matrix-head" onClick={() => toggleMany(visibleClasses.map((item) => key(item.id, name)))}>{name}</button></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((teacher) => (
              <Fragment key={teacher.id}>
                <tr className="matrix-teacher-row">
                  <th colSpan={columns.length + 1}>
                    <button type="button" className="matrix-head" onClick={() => toggleMany(teacher.classes.flatMap((item) => columns.map((name) => key(item.id, name))))}>{teacher.name} ({teacher.classes.length} صف)</button>
                  </th>
                </tr>
                {teacher.classes.map((item) => (
                  <tr key={item.id}>
                    <th><button type="button" className="matrix-head" onClick={() => toggleMany(columns.map((name) => key(item.id, name)))}>{item.name}</button><small className="table-subtext">{item.stage === "basic" ? "أساسي 1–4" : "5 فما فوق"}</small></th>
                    {columns.map((name) => {
                      const value = key(item.id, name);
                      return <td key={name} className="matrix-cell"><input type="checkbox" checked={checked.has(value)} onChange={() => toggleMany([value])} aria-label={`${name} — ${teacher.name} — ${item.name}`} /></td>;
                    })}
                  </tr>
                ))}
              </Fragment>
            ))}
            {!visible.length ? <tr><td colSpan={columns.length + 1} className="empty-state">لا نتائج مطابقة.</td></tr> : null}
          </tbody>
        </table>
      </div>

      <div className="cert-savebar" style={{ marginTop: 14 }}>
        <button className="btn btn-primary" type="submit" disabled={pending || (!additions && !removals)}><Link2 size={17} />{pending ? "جارٍ الحفظ..." : "حفظ مواد كل المعلمين"}</button>
        <span className="cert-hint">{checked.size} ربط محدد{additions || removals ? ` — تغييرات غير محفوظة: +${additions} / −${removals}` : ""}</span>
        {state.message ? <span className={`alert ${state.ok ? "alert-success" : "alert-error"}`} role="status" style={{ margin: 0 }}>{state.message}</span> : null}
      </div>
    </form>
  );
}
