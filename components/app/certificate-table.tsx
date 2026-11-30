"use client";

import { PenLine, Printer, Trash2 } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { deleteCertificatesAction, updateCertificateAction } from "@/app/certificate-actions";
import { AWARD_TYPES } from "@/lib/certificates";

export type CertificateRow = {
  id: string;
  studentName: string;
  className: string;
  teacherName: string;
  managerName: string;
  awardType: string;
  gender: string;
  reason: string;
  stage: "kids" | "formal";
};

export function CertificateTable({ rows, teacherId }: { rows: CertificateRow[]; teacherId: string }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();
  const allSelected = rows.length > 0 && selected.size === rows.length;
  const selectedIds = useMemo(() => rows.filter((row) => selected.has(row.id)).map((row) => row.id), [rows, selected]);

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function editReason(row: CertificateRow) {
    const value = window.prompt(
      `عبارة تقدير خاصة لـ ${row.studentName}\n(تحل محل {السبب} في نص الشهادة. اتركها فارغة للعودة إلى العبارة التلقائية حسب نوع الشهادة)`,
      row.reason,
    );
    if (value === null) return;
    update(row.id, "reason", value.trim());
  }

  function update(id: string, key: "awardType" | "gender" | "reason", value: string) {
    const data = new FormData();
    data.set("teacherId", teacherId);
    data.set("id", id);
    data.set(key, value);
    startTransition(() => updateCertificateAction(data));
  }

  function remove(ids: string[]) {
    if (!ids.length) return;
    if (!window.confirm(ids.length === 1 ? "حذف هذه الشهادة؟" : `حذف ${ids.length} شهادة محددة؟`)) return;
    const data = new FormData();
    data.set("teacherId", teacherId);
    ids.forEach((id) => data.append("ids", id));
    startTransition(async () => {
      await deleteCertificatesAction(data);
      setSelected(new Set());
    });
  }

  const printHref = (ids: string[]) => `/print/certificates?teacherId=${teacherId}&ids=${ids.join(",")}`;

  return (
    <>
      <div className="cert-bulk-bar">
        <span>{selected.size ? `محدد: ${selected.size}` : "حدّد طلابًا لطباعة شهاداتهم فقط"}</span>
        <a className={`btn btn-primary btn-small${selected.size ? "" : " is-disabled"}`} aria-disabled={!selected.size} href={selected.size ? printHref(selectedIds) : undefined} target="_blank" rel="noreferrer">
          <Printer size={15} />طباعة المحدد
        </a>
        <button className="btn btn-danger btn-small" type="button" disabled={!selected.size || pending} onClick={() => remove(selectedIds)}>
          <Trash2 size={15} />حذف المحدد
        </button>
      </div>
      <div className="data-table-wrap">
        <table className="data-table cert-table">
          <thead>
            <tr>
              <th style={{ width: 36 }}>
                <input type="checkbox" aria-label="تحديد الكل" checked={allSelected} onChange={() => setSelected(allSelected ? new Set() : new Set(rows.map((row) => row.id)))} />
              </th>
              <th>اسم الطالب</th>
              <th>الصف</th>
              <th>نوع الشهادة</th>
              <th>الجنس</th>
              <th>التصميم</th>
              <th>مربي الصف / المدير</th>
              <th>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className={selected.has(row.id) ? "is-selected" : undefined}>
                <td><input type="checkbox" aria-label={`تحديد ${row.studentName}`} checked={selected.has(row.id)} onChange={() => toggle(row.id)} /></td>
                <td>
                  <strong>{row.studentName}</strong>
                  {row.reason ? <div className="table-subtext cert-custom-reason">✎ {row.reason}</div> : null}
                </td>
                <td>{row.className}</td>
                <td>
                  <select className="cert-inline-select" defaultValue={row.awardType} onChange={(event) => update(row.id, "awardType", event.target.value)} aria-label="نوع الشهادة">
                    {AWARD_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                  </select>
                </td>
                <td>
                  <select className="cert-inline-select" defaultValue={row.gender} onChange={(event) => update(row.id, "gender", event.target.value)} aria-label="الجنس">
                    <option value="male">ذكر</option>
                    <option value="female">أنثى</option>
                  </select>
                </td>
                <td><span className={`cert-stage-pill ${row.stage}`}>{row.stage === "kids" ? "أطفال" : "رسمي"}</span></td>
                <td className="table-subtext">{row.teacherName || "—"}<br />{row.managerName || <span style={{ color: "var(--red)" }}>بدون اسم مدير</span>}</td>
                <td>
                  <div className="cert-row-actions">
                    <button className="btn btn-secondary btn-small" type="button" onClick={() => editReason(row)} disabled={pending} title="عبارة تقدير خاصة بهذا الطالب"><PenLine size={15} /></button>
                    <a className="btn btn-secondary btn-small" href={printHref([row.id])} target="_blank" rel="noreferrer" title="طباعة أو تحميل هذه الشهادة"><Printer size={15} /></a>
                    <button className="btn btn-danger btn-small" type="button" onClick={() => remove([row.id])} disabled={pending} title="حذف"><Trash2 size={15} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
