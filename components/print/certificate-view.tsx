import "@fontsource/aref-ruqaa/arabic-700.css";
import "@fontsource/amiri/arabic-400.css";
import "@fontsource/amiri/arabic-700.css";
import "@fontsource/baloo-bhaijaan-2/arabic-500.css";
import "@fontsource/baloo-bhaijaan-2/arabic-700.css";
import "@fontsource/baloo-bhaijaan-2/arabic-800.css";
import "@fontsource/lalezar/arabic-400.css";
import "@fontsource/reem-kufi/arabic-500.css";
import "@fontsource/reem-kufi/arabic-700.css";
import "./certificates.css";

import {
  FormalGoldArt,
  FormalIslamicArt,
  FormalPalestineArt,
  KidsRainbowArt,
  KidsSpaceArt,
  KidsStarsArt,
  PalestineFlag,
} from "@/components/print/certificate-art";
import {
  awardReasonText,
  awardTypeLabel,
  designStage,
  studentTitle,
  wishText,
  type CertificateDesign,
  type Gender,
  type StateLogoMode,
} from "@/lib/certificates";

export type CertificateViewData = {
  studentName: string;
  className: string;
  teacherName: string;
  managerName: string;
  academicYear: string;
  awardType: string;
  gender: string;
  reason?: string;
};

export type CertificateBranding = {
  schoolName: string;
  directorate: string;
  schoolLogo?: string | null;
  stateLogo?: string | null;
  stateLogoMode: StateLogoMode;
  showMinistryHeader: boolean;
};

const ART: Record<CertificateDesign, () => React.ReactElement> = {
  "kids-stars": KidsStarsArt,
  "kids-rainbow": KidsRainbowArt,
  "kids-space": KidsSpaceArt,
  "formal-gold": FormalGoldArt,
  "formal-islamic": FormalIslamicArt,
  "formal-palestine": FormalPalestineArt,
};

function StateLogo({ branding }: { branding: CertificateBranding }) {
  if (branding.stateLogoMode === "none") return <span className="cert-logo cert-logo-empty" />;
  if (branding.stateLogoMode === "flag") return <PalestineFlag className="cert-logo cert-flag" />;
  if (branding.stateLogoMode === "custom" && branding.stateLogo) return <img className="cert-logo" src={branding.stateLogo} alt="شعار الدولة" />;
  return <img className="cert-logo" src="/palestine-emblem.svg" alt="شعار دولة فلسطين" />;
}

function SchoolLogo({ branding }: { branding: CertificateBranding }) {
  if (!branding.schoolLogo) return <span className="cert-logo cert-logo-empty" />;
  return <img className="cert-logo" src={branding.schoolLogo} alt="شعار المدرسة" />;
}

function nameSizeClass(name: string) {
  const length = name.trim().length;
  if (length > 34) return " cert-name-xs";
  if (length > 26) return " cert-name-sm";
  return "";
}

function schoolLabel(schoolName: string) {
  const name = schoolName.trim();
  if (!name) return "";
  return name.startsWith("مدرسة") ? name : `مدرسة ${name}`;
}

export function CertificateView({ data, branding, design }: { data: CertificateViewData; branding: CertificateBranding; design: CertificateDesign }) {
  const stage = designStage(design);
  const gender: Gender = data.gender === "female" ? "female" : "male";
  const Art = ART[design];
  const school = schoolLabel(branding.schoolName);
  const reason = data.reason?.trim() || awardReasonText({ awardType: data.awardType, gender, stage });
  const label = awardTypeLabel(data.awardType);
  const title = studentTitle(gender, stage);

  return (
    <article className={`cert-page cert-${design} cert-stage-${stage}`} aria-label={`شهادة تقدير - ${data.studentName}`}>
      <Art />
      {design === "formal-gold" ? <img className="cert-watermark" src="/palestine-emblem.svg" alt="" aria-hidden="true" /> : null}

      <div className="cert-content">
        {stage === "formal" ? (
          <header className="cert-head">
            <div className="cert-head-text">
              {branding.showMinistryHeader ? (
                <>
                  <strong>دولة فلسطين</strong>
                  <span>وزارة التربية والتعليم</span>
                  {branding.directorate ? <span>مديرية التربية والتعليم / {branding.directorate}</span> : null}
                </>
              ) : null}
              {school ? <span className="cert-head-school">{school}</span> : null}
            </div>
            <StateLogo branding={branding} />
            <div className="cert-head-side">
              <SchoolLogo branding={branding} />
            </div>
          </header>
        ) : (
          <header className="cert-head cert-head-kids">
            <StateLogo branding={branding} />
            <div className="cert-head-text">
              {branding.showMinistryHeader ? <span>دولة فلسطين · وزارة التربية والتعليم</span> : null}
              {school ? <strong>{school}</strong> : null}
            </div>
            <SchoolLogo branding={branding} />
          </header>
        )}

        <div className="cert-main">
        <h1 className="cert-title">شهادة تقدير</h1>
        <div className="cert-badge">{stage === "kids" ? `★ ${label} ★` : label}</div>

        {stage === "kids" ? (
          <>
            <p className="cert-lead">نهدي هذه الشهادة بكل فخر إلى {title}</p>
            <div className={`cert-name${nameSizeClass(data.studentName)}`}>{data.studentName}</div>
            <p className="cert-body">
              {gender === "female" ? "طالبة" : "طالب"} الصف <b>{data.className}</b>، {reason}
            </p>
            <p className="cert-wish">{wishText(gender, stage)}</p>
          </>
        ) : (
          <>
            <p className="cert-lead">
              {school ? `تتقدم إدارة ${school}` : "تتقدم إدارة المدرسة"} بخالص الشكر وعظيم التقدير إلى {title}
            </p>
            <div className={`cert-name${nameSizeClass(data.studentName)}`}>{data.studentName}</div>
            <p className="cert-body">
              {gender === "female" ? "من طالبات" : "من طلبة"} الصف <b>{data.className}</b>، وذلك {reason}
              {data.academicYear ? <> خلال العام الدراسي <b dir="ltr">{data.academicYear}</b></> : null}،
              {" "}{wishText(gender, stage)}.
            </p>
          </>
        )}
        </div>

        <footer className="cert-signatures">
          <div className="cert-signature">
            <span className="cert-signature-role">{stage === "kids" ? "معلم/ة الصف" : "مربي/ة الصف"}</span>
            <span className="cert-signature-line" />
            <strong>{data.teacherName}</strong>
          </div>
          <div className="cert-seal">
            <span>{stage === "kids" && data.academicYear ? <><small>العام الدراسي</small><b dir="ltr">{data.academicYear}</b></> : "ختم المدرسة"}</span>
          </div>
          <div className="cert-signature">
            <span className="cert-signature-role">مدير/ة المدرسة</span>
            <span className="cert-signature-line" />
            <strong>{data.managerName}</strong>
          </div>
        </footer>
      </div>
    </article>
  );
}
