/** خطوات معالج إعداد الدفتر في صفحة «بياناتي وصفوفي». كل خطوة تُفتح برابط: /setup?step=... */
export const SETUP_STEPS = [
  { value: "profile", label: "بياناتي" },
  { value: "subjects", label: "المواد" },
  { value: "classes", label: "الصفوف" },
  { value: "link", label: "ربط المواد بالصفوف" },
  { value: "students", label: "الطلاب" },
  { value: "review", label: "المراجعة" },
] as const;

export type SetupStep = (typeof SETUP_STEPS)[number]["value"];

export function parseSetupStep(value: unknown): SetupStep {
  return SETUP_STEPS.some((step) => step.value === value) ? (value as SetupStep) : "profile";
}

export function neighborSteps(step: SetupStep) {
  const index = SETUP_STEPS.findIndex((item) => item.value === step);
  return { previous: SETUP_STEPS[index - 1]?.value ?? null, next: SETUP_STEPS[index + 1]?.value ?? null };
}
