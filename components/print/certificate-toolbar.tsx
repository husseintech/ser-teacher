"use client";

import { ArrowRight, Download, PenLine, Printer } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { CERTIFICATE_DESIGNS } from "@/lib/certificates";

export function CertificateToolbar({ count, kidsDesign, formalDesign, hasKids, hasFormal, fileName }: {
  count: number;
  kidsDesign: string;
  formalDesign: string;
  hasKids: boolean;
  hasFormal: boolean;
  fileName: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);

  const EDITABLE = ".cert-title, .cert-badge, .cert-lead, .cert-name, .cert-body, .cert-wish, .cert-signature-role, .cert-signature strong, .cert-head-text strong, .cert-head-text span";

  function toggleEditing() {
    const next = !editing;
    document.querySelectorAll<HTMLElement>(`.cert-print-root ${EDITABLE.split(", ").join(", .cert-print-root ")}`).forEach((element) => {
      if (next) element.setAttribute("contenteditable", "true");
      else element.removeAttribute("contenteditable");
    });
    document.querySelector(".cert-print-root")?.classList.toggle("cert-editing", next);
    setEditing(next);
    setStatus(next ? "وضع التعديل المباشر: اضغط على أي نص في الشهادة وعدّله، ثم اطبع أو حمّل PDF. هذه التعديلات مؤقتة ولا تُحفظ." : "");
  }

  function changeDesign(key: "kids" | "formal", value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set(key, value);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  async function downloadPdf() {
    const pages = Array.from(document.querySelectorAll<HTMLElement>(".cert-print-root .cert-page"));
    if (!pages.length) return;
    setBusy(true);
    try {
      document.querySelector(".cert-print-root")?.classList.remove("cert-editing");
      setStatus("جارٍ تجهيز الخطوط والصور...");
      await document.fonts.ready;
      const [{ toJpeg }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
      const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
      for (let index = 0; index < pages.length; index += 1) {
        setStatus(`جارٍ إنشاء ملف PDF: الشهادة ${index + 1} من ${pages.length}`);
        const page = pages[index];
        const image = await toJpeg(page, {
          quality: 0.93,
          pixelRatio: pages.length > 60 ? 1.6 : 2.2,
          backgroundColor: "#ffffff",
          style: { margin: "0", boxShadow: "none" },
        });
        if (index > 0) pdf.addPage("a4", "landscape");
        pdf.addImage(image, "JPEG", 0, 0, 297, 210, undefined, "FAST");
      }
      pdf.save(`${fileName}.pdf`);
      setStatus(`تم تحميل ملف PDF (${pages.length} شهادة) ✓`);
    } catch (error) {
      console.error(error);
      setStatus("تعذر إنشاء PDF في هذا المتصفح. استخدم زر الطباعة واختر «حفظ بتنسيق PDF».");
    } finally {
      if (editing) document.querySelector(".cert-print-root")?.classList.add("cert-editing");
      setBusy(false);
    }
  }

  return (
    <div className="cert-toolbar no-print">
      <button className="btn btn-primary" onClick={() => window.print()} type="button" disabled={busy}><Printer size={18} />طباعة مباشرة</button>
      <button className="btn btn-dark" onClick={downloadPdf} type="button" disabled={busy}><Download size={18} />{busy ? "جارٍ التجهيز..." : "تحميل PDF"}</button>
      <button className={`btn ${editing ? "btn-primary" : "btn-secondary"}`} onClick={toggleEditing} type="button" disabled={busy}>
        <PenLine size={18} />{editing ? "إنهاء التعديل" : "تعديل النصوص مباشرة"}
      </button>
      {hasKids ? (
        <label>
          تصميم 1–4:
          <select value={kidsDesign} onChange={(event) => changeDesign("kids", event.target.value)}>
            {CERTIFICATE_DESIGNS.filter((d) => d.stage === "kids").map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </label>
      ) : null}
      {hasFormal ? (
        <label>
          تصميم 5+:
          <select value={formalDesign} onChange={(event) => changeDesign("formal", event.target.value)}>
            {CERTIFICATE_DESIGNS.filter((d) => d.stage === "formal").map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </label>
      ) : null}
      <button className="btn btn-secondary" onClick={() => (window.history.length > 1 ? window.history.back() : window.close())} type="button"><ArrowRight size={18} />عودة</button>
      <span className="cert-toolbar-count">{count} شهادة · A4 بالعرض</span>
      {status ? <span className="cert-toolbar-status" role="status">{status}</span> : null}
      <span className="cert-toolbar-tip">💡 عند الطباعة: اختر الاتجاه «أفقي»، الهوامش «بلا»، وفعّل «رسومات الخلفية».</span>
    </div>
  );
}
