"use client";

import { Link2 } from "lucide-react";
import { useActionState, useState } from "react";
import { saveAssignmentsMatrixAction } from "@/app/setup-actions";
import { initialActionState } from "@/lib/action-state";

type Item = { id: string; name: string };

export function AssignmentMatrix({ teacherId, classes, subjects, links }: { teacherId: string; classes: Item[]; subjects: Item[]; links: string[] }) {
  const [state, action, pending] = useActionState(saveAssignmentsMatrixAction, initialActionState);
  const [checked, setChecked] = useState<Set<string>>(new Set(links));
  const initial = new Set(links);
  const key = (classId: string, subjectId: string) => `${classId}:${subjectId}`;
  const removals = [...initial].filter((value) => !checked.has(value)).length;
  const additions = [...checked].filter((value) => !initial.has(value)).length;

  function toggleMany(keys: string[]) {
    setChecked((current) => {
      const next = new Set(current);
      const allOn = keys.every((value) => next.has(value));
      keys.forEach((value) => (allOn ? next.delete(value) : next.add(value)));
      return next;
    });
  }

  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (removals && !window.confirm(`سيُلغى ربط ${removals} من المواد بصفوفها. دفاتر العلامات المحفوظة لا تُحذف. هل تريد المتابعة؟`)) event.preventDefault();
      }}
    >
      <input type="hidden" name="teacherId" value={teacherId} />
      {[...checked].map((value) => <input key={value} type="hidden" name="pair" value={value} />)}

      <p className="cert-hint" style={{ marginTop: 0 }}>ضع علامة عند كل مادة تدرّسها في كل صف. اضغط اسم الصف لتحديد صفه كاملًا، أو اسم المادة لتحديد عمودها كاملًا.</p>
      <div className="data-table-wrap">
        <table className="data-table matrix-table">
          <thead>
            <tr>
              <th>الصف</th>
              {subjects.map((subject) => (
                <th key={subject.id}><button type="button" className="matrix-head" onClick={() => toggleMany(classes.map((item) => key(item.id, subject.id)))}>{subject.name}</button></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {classes.map((item) => (
              <tr key={item.id}>
                <th><button type="button" className="matrix-head" onClick={() => toggleMany(subjects.map((subject) => key(item.id, subject.id)))}>{item.name}</button></th>
                {subjects.map((subject) => {
                  const value = key(item.id, subject.id);
                  return (
                    <td key={subject.id} className="matrix-cell">
                      <input type="checkbox" checked={checked.has(value)} onChange={() => toggleMany([value])} aria-label={`${subject.name} — ${item.name}`} />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="cert-savebar" style={{ marginTop: 14 }}>
        <button className="btn btn-primary" type="submit" disabled={pending || (!additions && !removals)}><Link2 size={17} />{pending ? "جارٍ الحفظ..." : "حفظ الربط"}</button>
        <button className="btn btn-secondary btn-small" type="button" onClick={() => setChecked(new Set(classes.flatMap((item) => subjects.map((subject) => key(item.id, subject.id)))))}>تحديد الكل</button>
        <button className="btn btn-secondary btn-small" type="button" onClick={() => setChecked(new Set())}>مسح الكل</button>
        <span className="cert-hint">{checked.size} ربط محدد{additions || removals ? ` — تغييرات غير محفوظة: +${additions} / −${removals}` : ""}</span>
        {state.message ? <span className={`alert ${state.ok ? "alert-success" : "alert-error"}`} role="status" style={{ margin: 0 }}>{state.message}</span> : null}
      </div>
    </form>
  );
}
