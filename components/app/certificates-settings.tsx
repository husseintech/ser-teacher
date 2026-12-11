import { CertificateSettingsForm } from "@/components/app/certificate-settings-form";
import { CertificateTextsEditor } from "@/components/app/certificate-texts-editor";
import { CertificateThumb } from "@/components/app/certificate-thumb";
import { CertificateView } from "@/components/print/certificate-view";
import type { TeacherProfile, User } from "@/db/schema";
import { profileBranding, profileSettings, signatureDefaults } from "@/lib/certificate-data";
import type { SettingsSection } from "@/lib/certificate-tabs";
import { CERTIFICATE_DESIGNS } from "@/lib/certificates";

/** القسم 2: كل الإعدادات منفصلة عن الطلاب والطباعة: المدرسة والشعارات، التصميم، العبارات. */
export function CertificatesSettings({ user, profile, section }: { user: User; profile: TeacherProfile; section: SettingsSection }) {
  const settings = profileSettings(profile);
  const branding = profileBranding(profile, settings);
  const defaults = signatureDefaults(user, profile, settings);

  const sample = {
    teacherName: defaults.teacherName || "اسم مربي الصف",
    managerName: defaults.principalName || "اسم مدير المدرسة",
    academicYear: profile.academicYear,
    awardType: "excellence",
    gender: settings.defaultGender,
  };
  const previews = Object.fromEntries(
    CERTIFICATE_DESIGNS.map((design) => [
      design.value,
      <CertificateThumb key={design.value}>
        <CertificateView
          design={design.value}
          branding={branding}
          data={{ ...sample, studentName: settings.defaultGender === "female" ? "سارة محمود حسن" : "محمد أحمد علي", className: design.stage === "kids" ? "الثالث أ" : "السادس ب" }}
        />
      </CertificateThumb>,
    ]),
  );

  return (
    <CertificateSettingsForm
      teacherId={profile.id}
      schoolName={profile.schoolName}
      settings={settings}
      schoolLogo={profile.schoolLogo}
      stateLogo={profile.stateLogo}
      previews={previews}
      initialSection={section}
      textsPanel={
        <CertificateTextsEditor
          teacherId={profile.id}
          initialTexts={settings.texts}
          branding={branding}
          designs={{ kids: settings.kidsDesign, formal: settings.formalDesign }}
          sample={{ teacherName: sample.teacherName, managerName: sample.managerName, academicYear: sample.academicYear }}
          defaultGender={settings.defaultGender}
        />
      }
    />
  );
}
