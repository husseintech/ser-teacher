"use client";

import { Check, ImageUp, Save, Trash2 } from "lucide-react";
import { useState, useTransition, type ChangeEvent, type ReactNode } from "react";
import { saveCertificateSettingsAction } from "@/app/certificate-actions";
import { SETTINGS_SECTIONS, type SettingsSection } from "@/lib/certificate-tabs";
import { CERTIFICATE_DESIGNS, STATE_LOGO_MODES, type CertificateSettings } from "@/lib/certificates";

/** يضغط الصورة داخل المتصفح (أقصى بُعد 700px) قبل رفعها، ويحافظ على الشفافية. */
async function compressImage(file: File): Promise<string> {
  if (file.type === "image/svg+xml") {
    if (file.size > 900_000) throw new Error("ملف SVG كبير جدًا.");
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("تعذر قراءة الصورة."));
      reader.readAsDataURL(file);
    });
  }
  const bitmap = await createImageBitmap(file);
  const maxSide = 700;
  const ratio = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * ratio);
  canvas.height = Math.round(bitmap.height * ratio);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}

function LogoPicker({ label, name, current, onRemove }: { label: string; name: string; current?: string | null; onRemove?: () => void }) {
  const [preview, setPreview] = useState<string | null>(current ?? null);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  async function onChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    try {
      const dataUrl = await compressImage(file);
      setPreview(dataUrl);
      setValue(dataUrl);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "تعذر قراءة الصورة.");
    }
  }

  return (
    <div className="cert-logo-picker">
      <div className="cert-logo-preview">{preview ? <img src={preview} alt={label} /> : <ImageUp size={30} color="#9aa9b1" />}</div>
      <div className="field" style={{ flex: 1 }}>
        <label>{label}</label>
        <input className="input" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={onChange} />
        <input type="hidden" name={name} value={value} />
        {error ? <span className="cert-hint" style={{ color: "var(--red)" }}>{error}</span> : <span className="cert-hint">PNG بخلفية شفافة يعطي أفضل نتيجة.</span>}
        {onRemove && preview ? (
          <button className="btn btn-secondary btn-small" type="button" onClick={() => { setPreview(null); setValue(""); onRemove(); }} style={{ alignSelf: "flex-start" }}>
            <Trash2 size={14} />إزالة الشعار
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function CertificateSettingsForm({
  teacherId,
  schoolName,
  settings,
  schoolLogo,
  stateLogo,
  previews,
  initialSection = "school",
  textsPanel,
}: {
  teacherId: string;
  schoolName: string;
  settings: CertificateSettings;
  schoolLogo?: string | null;
  stateLogo?: string | null;
  previews: Record<string, ReactNode>;
  initialSection?: SettingsSection;
  textsPanel: ReactNode;
}) {
  const [section, setSection] = useState<SettingsSection>(initialSection);
  const [stateMode, setStateMode] = useState(settings.stateLogoMode);
  const [kidsDesign, setKidsDesign] = useState(settings.kidsDesign);
  const [formalDesign, setFormalDesign] = useState(settings.formalDesign);
  const [removeSchoolLogo, setRemoveSchoolLogo] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function openSection(next: SettingsSection) {
    setSection(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", "settings");
    url.searchParams.set("section", next);
    window.history.replaceState(null, "", url);
  }

  function submit(formData: FormData) {
    setSaved(false);
    setError("");
    startTransition(async () => {
      try {
        await saveCertificateSettingsAction(formData);
        setSaved(true);
      } catch (problem) {
        setError(problem instanceof Error ? problem.message : "تعذر حفظ الإعدادات.");
      }
    });
  }

  return (
    <div className="cert-settings">
      <nav className="cert-subnav" role="tablist" aria-label="أقسام الإعدادات">
        {SETTINGS_SECTIONS.map((item) => (
          <button key={item.value} type="button" role="tab" aria-selected={section === item.value} className={`cert-subnav-item${section === item.value ? " active" : ""}`} onClick={() => openSection(item.value)}>
            {item.label}
          </button>
        ))}
      </nav>

      <div className="cert-settings-body">
        <form action={submit} className="form-grid cert-settings-form" hidden={section === "texts"}>
          <input type="hidden" name="teacherId" value={teacherId} />
          <input type="hidden" name="kidsDesign" value={kidsDesign} />
          <input type="hidden" name="formalDesign" value={formalDesign} />
          {removeSchoolLogo ? <input type="hidden" name="removeSchoolLogo" value="on" /> : null}

          <section className="card cert-settings-card" hidden={section !== "school"}>
            <div className="card-title"><div><h2>المدرسة والشعارات</h2><span className="cert-hint">تظهر هذه البيانات على كل شهادة.</span></div></div>
            <div className="form-grid">
              <div className="form-row">
                <div className="field">
                  <label htmlFor="cert-school-name">اسم المدرسة كما يظهر على الشهادة</label>
                  <input className="input" id="cert-school-name" name="schoolName" defaultValue={schoolName} placeholder="مثال: ذكور المنصور الأساسية" />
                </div>
                <div className="field">
                  <label htmlFor="cert-principal">اسم مدير/ة المدرسة (افتراضي)</label>
                  <input className="input" id="cert-principal" name="principalName" defaultValue={settings.principalName} placeholder="يُستخدم إن لم يُكتب في ملف الإكسل" />
                </div>
              </div>

              <div className="form-row">
                <div className="field">
                  <label htmlFor="cert-gender">جنس الطلاب الافتراضي (لصياغة النص)</label>
                  <select className="input" id="cert-gender" name="defaultGender" defaultValue={settings.defaultGender}>
                    <option value="male">ذكور (الطالب، لتفوقه)</option>
                    <option value="female">إناث (الطالبة، لتفوقها)</option>
                  </select>
                </div>
                <label className="check-option" style={{ alignSelf: "end" }}>
                  <input type="checkbox" name="showMinistryHeader" defaultChecked={settings.showMinistryHeader} />
                  إظهار ترويسة «دولة فلسطين – وزارة التربية والتعليم»
                </label>
              </div>

              <div className="cert-logos-grid">
                <LogoPicker label="شعار المدرسة" name="schoolLogoData" current={removeSchoolLogo ? null : schoolLogo} onRemove={() => setRemoveSchoolLogo(true)} />
                <div className="cert-state-logo">
                  <span className="cert-group-label">شعار الدولة</span>
                  <div className="cert-chip-row">
                    {STATE_LOGO_MODES.map((mode) => (
                      <label key={mode.value} className={`cert-chip${stateMode === mode.value ? " active" : ""}`}>
                        <input type="radio" name="stateLogoMode" value={mode.value} checked={stateMode === mode.value} onChange={() => setStateMode(mode.value)} />
                        {mode.value === "emblem" ? <img src="/palestine-emblem.svg" alt="" width={18} height={24} /> : null}
                        {mode.label}
                      </label>
                    ))}
                  </div>
                  {stateMode === "custom" ? <LogoPicker label="ارفع شعار الدولة" name="stateLogoData" current={stateLogo} /> : null}
                  <span className="cert-hint">شعار دولة فلسطين الرسمي مضمَّن في الموقع (مصدره ويكيميديا – ملكية عامة)، ولا حاجة لتحميله.</span>
                </div>
              </div>
            </div>
          </section>

          <section className="card cert-settings-card" hidden={section !== "design"}>
            <div className="card-title"><div><h2>التصميم</h2><span className="cert-hint">اختر تصميمًا افتراضيًا لكل مرحلة، ويمكن تبديله أيضًا من صفحة الطباعة.</span></div></div>
            <div className="form-grid">
              {(["kids", "formal"] as const).map((stage) => (
                <div key={stage} className="cert-design-group">
                  <span className="cert-group-label">
                    {stage === "kids" ? "تصميم شهادات الصفوف (1 – 4) — طابع طفولي" : "تصميم شهادات الصفوف (5 فما فوق) — طابع رسمي"}
                  </span>
                  <div className="cert-design-grid">
                    {CERTIFICATE_DESIGNS.filter((design) => design.stage === stage).map((design) => {
                      const active = (stage === "kids" ? kidsDesign : formalDesign) === design.value;
                      return (
                        <button
                          key={design.value}
                          type="button"
                          className={`cert-design-card${active ? " active" : ""}`}
                          onClick={() => (stage === "kids" ? setKidsDesign(design.value) : setFormalDesign(design.value))}
                          aria-pressed={active}
                        >
                          {previews[design.value]}
                          <span className="cert-design-name">
                            {active ? <Check size={16} /> : null}
                            {design.label}
                          </span>
                          <span className="cert-design-desc">{design.description}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="cert-savebar">
            <button className="btn btn-primary" disabled={pending} type="submit">
              <Save size={18} />{pending ? "جارٍ الحفظ..." : "حفظ الإعدادات"}
            </button>
            {saved ? <span className="alert alert-success" role="status" style={{ margin: 0 }}>تم حفظ الإعدادات ✓</span> : null}
            {error ? <span className="alert alert-error" role="alert" style={{ margin: 0 }}>{error}</span> : null}
          </div>
        </form>

        <section className="card cert-settings-card" hidden={section !== "texts"}>
          <div className="card-title"><div><h2>عبارات الشهادة</h2><span className="cert-hint">عدّل كل نص وشاهد النتيجة فورًا. لكل مرحلة عباراتها، وتُطبَّق على جميع الشهادات.</span></div></div>
          {textsPanel}
        </section>
      </div>
    </div>
  );
}
