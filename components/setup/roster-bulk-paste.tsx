"use client";

import { ClipboardPaste } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { bulkRosterAction } from "@/app/setup-actions";
import { initialActionState } from "@/lib/action-state";
import { MAX_STUDENTS_PER_CLASS, parseRosterPaste } from "@/lib/setup-helpers";

const key = (name: string) => name.replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();

export function RosterBulkPaste({ teacherId, classes }: { teacherId: string; classes: { name: string; studentsCount: number }[] }) {
  const [state, action, pending] = useActionState(bulkRosterAction, initialActionState);
  const [text, setText] = useState("");
  const [defaultClass, setDefaultClass] = useState("");
  const [createMissing, setCreateMissing] = useState(true);

  useEffect(() => {
    if (state.ok) setText("");
  }, [state]);

  const entries = parseRosterPaste(text, defaultClass);
  const known = new Map(classes.map((item) => [key(item.name), item]));
  const groups = new Map<string, number>();
  entries.forEach((entry) => groups.set(entry.className, (groups.get(entry.className) ?? 0) + 1));
  const noClass = groups.get("") ?? 0;

  return (
    <form action={action} className="form-grid">
      <input type="hidden" name="teacherId" value={teacherId} />
      <div className="form-row">
        <div className="field">
          <label htmlFor="bulk-class">الصف لأي سطر بلا صف</label>
          <select className="select" id="bulk-class" name="className" value={defaultClass} onChange={(event) => setDefaultClass(event.target.value)}>
            <option value="">— لا يوجد (سألصق عمود الصف) —</option>
            {classes.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
          </select>
        </div>
        <label className="check-option" style={{ alignSelf: "end" }}>
          <input type="checkbox" name="createMissing" checked={createMissing} onChange={(event) => setCreateMissing(event.target.checked)} />
          إنشاء الصفوف غير الموجودة تلقائيًا
        </label>
      </div>
      <div className="field">
        <label htmlFor="bulk-names">الأسماء</label>
        <textarea className="textarea" id="bulk-names" name="names" rows={8} value={text} onChange={(event) => setText(event.target.value)} placeholder={"انسخ من إكسل عمودين (الاسم ثم الصف) والصقهما هنا\nأحمد محمد علي\tالرابع أ\nسارة خالد حسن\tالخامس ب"} />
        <span className="cert-hint">يُضاف الطلاب إلى القوائم الحالية ولا تُستبدل. الأسماء المكررة تُتجاهل.</span>
      </div>

      {entries.length ? (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead><tr><th>الصف</th><th>عدد الأسماء</th><th>الحالة</th></tr></thead>
            <tbody>
              {[...groups.entries()].map(([name, count]) => {
                const match = name ? known.get(key(name)) : undefined;
                const over = match && match.studentsCount + count > MAX_STUDENTS_PER_CLASS;
                return (
                  <tr key={name || "none"}>
                    <td><strong>{name || "بلا صف"}</strong></td>
                    <td>{count}</td>
                    <td>{!name ? <span style={{ color: "var(--red)" }}>اختر صفًا افتراضيًا</span> : over ? <span style={{ color: "var(--red)" }}>سيتجاوز {MAX_STUDENTS_PER_CLASS} طالبًا</span> : match ? "موجود" : createMissing ? "سيُنشأ" : <span style={{ color: "var(--red)" }}>غير موجود — سيُتجاهل</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}

      <div className="print-actions">
        <button className="btn btn-primary" type="submit" disabled={pending || !entries.length || noClass > 0}><ClipboardPaste size={17} />{pending ? "جارٍ الحفظ..." : `إضافة ${entries.length || ""} طالب`}</button>
      </div>
      {state.message ? <div className={`alert ${state.ok ? "alert-success" : "alert-error"}`} role="status">{state.message}</div> : null}
    </form>
  );
}
