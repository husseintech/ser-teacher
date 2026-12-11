import { parseGradeLevel } from "./certificates";

/** دوال نقية تُستخدم في معالج إعداد الدفتر (المتصفح والخادم). */

export const GRADE_NAMES = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر", "الحادي عشر", "الثاني عشر"] as const;
export const SECTION_LETTERS = ["أ", "ب", "ج", "د", "هـ", "و"] as const;

export const COMMON_SUBJECTS = [
  "اللغة العربية",
  "الرياضيات",
  "العلوم والحياة",
  "اللغة الإنجليزية",
  "التربية الإسلامية",
  "التربية الاجتماعية والوطنية",
  "التربية الفنية",
  "التربية الرياضية",
  "المهارات الحياتية",
  "الحاسوب",
] as const;

export const MAX_SUBJECTS_PER_SAVE = 30;
export const MAX_CLASSES_PER_SAVE = 60;
export const MAX_STUDENTS_PER_CLASS = 50;

/** يفصل قائمة أسماء بسطر جديد أو فاصلة (عربية أو لاتينية) أو فاصلة منقوطة، ويحذف التكرار والفراغ. */
export function splitList(raw: string, minLength = 2, maxLength = 80): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(/[\r\n,،;؛]+/)) {
    const value = part.replace(/\s+/g, " ").trim().slice(0, maxLength);
    if (value.length < minLength || seen.has(value)) continue;
    seen.add(value);
    result.push(value);
  }
  return result;
}

export type ClassStage = "basic" | "upper";

/** الصفوف 1–4 دفتر المرحلة الأساسية، وما عداها (أو ما لا يُفهم رقمه) دفتر الخامس فما فوق. */
export function stageForClassName(name: string): ClassStage {
  const grade = parseGradeLevel(name);
  return grade !== null && grade <= 4 ? "basic" : "upper";
}

export function buildClassNames(grades: number[], sections: string[]): string[] {
  const names: string[] = [];
  for (const grade of [...grades].sort((a, b) => a - b)) {
    const label = GRADE_NAMES[grade - 1];
    if (!label) continue;
    if (!sections.length) names.push(label);
    else for (const section of sections) names.push(`${label} ${section}`);
  }
  return names;
}

export type RosterEntry = { name: string; className: string };

/** يحلل أسماء ملصوقة: سطر لكل طالب، ويدعم «الاسم ⇥ الصف» عند النسخ من إكسل، ويحذف الترقيم والتكرار. */
export function parseRosterPaste(raw: string, defaultClass = ""): RosterEntry[] {
  const seen = new Set<string>();
  const entries: RosterEntry[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const cells = line.split("\t");
    const name = cells[0].replace(/^\s*[0-9٠-٩]+\s*[.\-)–]\s*/, "").replace(/\s+/g, " ").trim().slice(0, 120);
    const className = (cells[1] ?? "").replace(/\s+/g, " ").trim().slice(0, 60) || defaultClass.trim();
    if (name.length < 2) continue;
    const key = `${className}|${name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push({ name, className });
  }
  return entries;
}
