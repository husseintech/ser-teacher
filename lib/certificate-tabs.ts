import { parseGradeLevel } from "@/lib/certificates";

/** أقسام صفحة شهادات التقدير. كل قسم مستقل ويُفتح برابط مباشر: ?tab=students|settings|print */
export const CERT_TABS = [
  { value: "students", label: "الطلاب", hint: "إدخال الطلاب واختيارهم" },
  { value: "settings", label: "الإعدادات", hint: "المدرسة والتصميم والعبارات" },
  { value: "print", label: "المعاينة والطباعة", hint: "راجع واطبع أو نزّل PDF" },
] as const;

export type CertTab = (typeof CERT_TABS)[number]["value"];

export function parseCertTab(value: unknown): CertTab {
  return CERT_TABS.some((tab) => tab.value === value) ? (value as CertTab) : "students";
}

export const SETTINGS_SECTIONS = [
  { value: "school", label: "المدرسة والشعارات" },
  { value: "design", label: "التصميم" },
  { value: "texts", label: "العبارات" },
] as const;

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number]["value"];

export function parseSettingsSection(value: unknown): SettingsSection {
  return SETTINGS_SECTIONS.some((section) => section.value === value) ? (value as SettingsSection) : "school";
}

export function compareClasses(a: string, b: string) {
  const ga = parseGradeLevel(a) ?? 99;
  const gb = parseGradeLevel(b) ?? 99;
  return ga - gb || a.localeCompare(b, "ar");
}
