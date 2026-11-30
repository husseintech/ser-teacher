// منطق شهادات التقدير المشترك بين الخادم والمتصفح (بدون أي اعتماد على الخادم).

export const AWARD_TYPES = [
  { value: "excellence", label: "التفوق الدراسي" },
  { value: "behavior", label: "حسن السلوك" },
  { value: "improvement", label: "التحسن الملحوظ" },
  { value: "manners", label: "الأدب والأخلاق الحميدة" },
  { value: "discipline", label: "الانضباط والالتزام" },
  { value: "participation", label: "المشاركة الفاعلة" },
  { value: "attendance", label: "المواظبة على الدوام" },
] as const;

export type AwardType = (typeof AWARD_TYPES)[number]["value"];
export const DEFAULT_AWARD_TYPE: AwardType = "excellence";

export type Gender = "male" | "female";
export type CertificateStage = "kids" | "formal";

export const CERTIFICATE_DESIGNS = [
  { value: "kids-stars", stage: "kids", label: "نجوم وألوان", description: "خلفية مبهجة بالنجوم والقصاصات الملونة وخط دائري ودود." },
  { value: "kids-rainbow", stage: "kids", label: "قوس قزح والغيوم", description: "قوس قزح وغيوم وشمس مبتسمة بألوان هادئة." },
  { value: "kids-space", stage: "kids", label: "رحلة إلى الفضاء", description: "صاروخ وكواكب ونجوم لبطل صغير ينطلق نحو التميز." },
  { value: "formal-gold", stage: "formal", label: "ذهبي كلاسيكي", description: "إطار مزدوج ذهبي وأركان مزخرفة وخط الرقعة للعنوان." },
  { value: "formal-islamic", stage: "formal", label: "زخرفة عربية إسلامية", description: "إطار هندسي بنجمة ثمانية وألوان أخضر وذهبي." },
  { value: "formal-palestine", stage: "formal", label: "رسمي بألوان فلسطين", description: "تصميم رسمي حديث بشريط بألوان العلم الفلسطيني." },
] as const;

export type CertificateDesign = (typeof CERTIFICATE_DESIGNS)[number]["value"];

export const STATE_LOGO_MODES = [
  { value: "emblem", label: "شعار دولة فلسطين (النسر)" },
  { value: "flag", label: "علم فلسطين" },
  { value: "custom", label: "شعار مرفوع من جهازي" },
  { value: "none", label: "بدون شعار دولة" },
] as const;
export type StateLogoMode = (typeof STATE_LOGO_MODES)[number]["value"];

export type CertificateSettings = {
  principalName: string;
  kidsDesign: CertificateDesign;
  formalDesign: CertificateDesign;
  stateLogoMode: StateLogoMode;
  defaultGender: Gender;
  showMinistryHeader: boolean;
  texts: CertificateTexts;
};

export const DEFAULT_CERTIFICATE_SETTINGS: CertificateSettings = {
  principalName: "",
  kidsDesign: "kids-stars",
  formalDesign: "formal-gold",
  stateLogoMode: "emblem",
  defaultGender: "male",
  showMinistryHeader: true,
  get texts() {
    return DEFAULT_TEXTS;
  },
};

export function isAwardType(value: unknown): value is AwardType {
  return typeof value === "string" && AWARD_TYPES.some((item) => item.value === value);
}

export function isDesign(value: unknown): value is CertificateDesign {
  return typeof value === "string" && CERTIFICATE_DESIGNS.some((item) => item.value === value);
}

export function designStage(design: CertificateDesign): CertificateStage {
  return design.startsWith("kids") ? "kids" : "formal";
}

export function awardTypeLabel(value: string) {
  return AWARD_TYPES.find((item) => item.value === value)?.label ?? AWARD_TYPES[0].label;
}

export function normalizeSettings(raw: unknown): CertificateSettings {
  const value = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof CertificateSettings, unknown>>;
  const kidsDesign = isDesign(value.kidsDesign) && designStage(value.kidsDesign) === "kids" ? value.kidsDesign : DEFAULT_CERTIFICATE_SETTINGS.kidsDesign;
  const formalDesign = isDesign(value.formalDesign) && designStage(value.formalDesign) === "formal" ? value.formalDesign : DEFAULT_CERTIFICATE_SETTINGS.formalDesign;
  const stateLogoMode = STATE_LOGO_MODES.some((item) => item.value === value.stateLogoMode) ? (value.stateLogoMode as StateLogoMode) : DEFAULT_CERTIFICATE_SETTINGS.stateLogoMode;
  return {
    principalName: typeof value.principalName === "string" ? value.principalName.trim().slice(0, 120) : "",
    kidsDesign,
    formalDesign,
    stateLogoMode,
    defaultGender: value.defaultGender === "female" ? "female" : "male",
    showMinistryHeader: value.showMinistryHeader !== false,
    texts: normalizeTexts(value.texts),
  };
}

/** يحوّل الأرقام العربية-الهندية والفارسية إلى أرقام لاتينية. */
function latinDigits(value: string) {
  return value.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

function normalizeArabic(value: string) {
  return value
    .replace(/[ً-ْـ]/g, "") // التشكيل والتطويل
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

// الترتيب مهم: الأعداد المركبة (الحادي عشر، الثاني عشر) قبل البسيطة.
const ORDINALS: Array<[RegExp, number]> = [
  [/(الحادي|حادي|الحاديه|حاديه)\s*عشر/, 11],
  [/(الثاني|ثاني|الثانيه|ثانيه)\s*عشر/, 12],
  [/(الاول|اول|الاولي|اولي)/, 1],
  [/(الثاني|ثاني|الثانيه|ثانيه)/, 2],
  [/(الثالث|ثالث|الثالثه|ثالثه)/, 3],
  [/(الرابع|رابع|الرابعه|رابعه)/, 4],
  [/(الخامس|خامس|الخامسه|خامسه)/, 5],
  [/(السادس|سادس|السادسه|سادسه)/, 6],
  [/(السابع|سابع|السابعه|سابعه)/, 7],
  [/(الثامن|ثامن|الثامنه|ثامنه)/, 8],
  [/(التاسع|تاسع|التاسعه|تاسعه)/, 9],
  [/(العاشر|عاشر|العاشره|عاشره)/, 10],
];

/** يستخرج رقم الصف (1–12) من اسم الصف مثل "الرابع أ" أو "صف 3/ب" أو "٥". */
export function parseGradeLevel(className: string): number | null {
  const text = normalizeArabic(latinDigits(className ?? ""));
  if (!text) return null;
  const digits = text.match(/\d{1,2}/);
  if (digits) {
    const grade = Number(digits[0]);
    if (grade >= 1 && grade <= 12) return grade;
  }
  for (const [pattern, grade] of ORDINALS) {
    if (pattern.test(text)) return grade;
  }
  return null;
}

/** الصفوف من الأول إلى الرابع تأخذ تصميم الأطفال، وما فوقها التصميم الرسمي. */
export function stageForClass(className: string): CertificateStage {
  const grade = parseGradeLevel(className);
  return grade !== null && grade <= 4 ? "kids" : "formal";
}

export function parseGender(value: unknown, fallback: Gender = "male"): Gender {
  const text = normalizeArabic(String(value ?? "")).toLowerCase();
  if (!text) return fallback;
  if (["انثي", "انثى", "طالبه", "بنت", "female", "f", "girl"].some((item) => text === normalizeArabic(item) || text.includes("انث"))) return "female";
  if (["ذكر", "طالب", "ولد", "male", "m", "boy"].some((item) => text === normalizeArabic(item))) return "male";
  return fallback;
}

/** يتعرف على نوع الشهادة من نص عربي حر في ملف الإكسل. */
export function parseAwardType(value: unknown, fallback: AwardType = DEFAULT_AWARD_TYPE): AwardType {
  if (isAwardType(value)) return value;
  const text = normalizeArabic(String(value ?? ""));
  if (!text) return fallback;
  if (text.includes("تفوق") || text.includes("متفوق") || text.includes("دراس")) return "excellence";
  if (text.includes("سلوك")) return "behavior";
  if (text.includes("تحسن") || text.includes("تقدم")) return "improvement";
  if (text.includes("ادب") || text.includes("اخلاق")) return "manners";
  if (text.includes("انضباط") || text.includes("التزام")) return "discipline";
  if (text.includes("مشارك") || text.includes("نشاط")) return "participation";
  if (text.includes("مواظب") || text.includes("دوام") || text.includes("حضور")) return "attendance";
  return fallback;
}

type WordingInput = { awardType: string; gender: Gender; stage: CertificateStage };

/** نص سبب التقدير بصيغة تناسب جنس الطالب والمرحلة. */
export function awardReasonText({ awardType, gender, stage }: WordingInput) {
  const f = gender === "female";
  if (stage === "kids") {
    switch (awardType) {
      case "behavior": return f ? "لأنها نجمة في سلوكها الرائع داخل الصف وخارجه" : "لأنه نجم في سلوكه الرائع داخل الصف وخارجه";
      case "improvement": return f ? "لأنها تتقدم كل يوم وتحسّن مستواها بجد واجتهاد" : "لأنه يتقدم كل يوم ويحسّن مستواه بجد واجتهاد";
      case "manners": return f ? "لأدبها الجميل وأخلاقها الحلوة مع الجميع" : "لأدبه الجميل وأخلاقه الحلوة مع الجميع";
      case "discipline": return f ? "لأنها منضبطة وملتزمة ومثال لزميلاتها" : "لأنه منضبط وملتزم ومثال لزملائه";
      case "participation": return f ? "لمشاركتها الرائعة ونشاطها المميز في الصف" : "لمشاركته الرائعة ونشاطه المميز في الصف";
      case "attendance": return f ? "لمواظبتها على الحضور كل يوم بنشاط وابتسامة" : "لمواظبته على الحضور كل يوم بنشاط وابتسامة";
      default: return f ? "لتفوقها الدراسي وتميزها، فهي بطلة متفوقة" : "لتفوقه الدراسي وتميزه، فهو بطل متفوق";
    }
  }
  switch (awardType) {
    case "behavior": return f ? "لحسن سلوكها وتعاملها الراقي، وكونها قدوة حسنة لزميلاتها" : "لحسن سلوكه وتعامله الراقي، وكونه قدوة حسنة لزملائه";
    case "improvement": return f ? "للتحسن الملحوظ في مستواها الدراسي، وما بذلته من جهد ومثابرة" : "للتحسن الملحوظ في مستواه الدراسي، وما بذله من جهد ومثابرة";
    case "manners": return f ? "لأدبها الرفيع وأخلاقها الحميدة واحترامها لمعلماتها وزميلاتها" : "لأدبه الرفيع وأخلاقه الحميدة واحترامه لمعلميه وزملائه";
    case "discipline": return f ? "لانضباطها والتزامها التام بالأنظمة والتعليمات المدرسية" : "لانضباطه والتزامه التام بالأنظمة والتعليمات المدرسية";
    case "participation": return f ? "لمشاركتها الفاعلة وإسهامها المميز في الأنشطة الصفية والمدرسية" : "لمشاركته الفاعلة وإسهامه المميز في الأنشطة الصفية والمدرسية";
    case "attendance": return f ? "لمواظبتها على الدوام المدرسي وحرصها على الحضور والانتظام" : "لمواظبته على الدوام المدرسي وحرصه على الحضور والانتظام";
    default: return f ? "لتفوقها الدراسي وتميزها العلمي" : "لتفوقه الدراسي وتميزه العلمي";
  }
}

export function studentTitle(gender: Gender, stage: CertificateStage) {
  if (stage === "kids") return gender === "female" ? "البطلة" : "البطل";
  return gender === "female" ? "الطالبة" : "الطالب";
}

export function wishText(gender: Gender, stage: CertificateStage) {
  if (stage === "kids") return gender === "female" ? "أحسنتِ يا بطلة! نفخر بكِ ونتمنى لكِ دوام التألق" : "أحسنتَ يا بطل! نفخر بك ونتمنى لك دوام التألق";
  return gender === "female" ? "متمنين لها دوام التقدم والنجاح والتميز" : "متمنين له دوام التقدم والنجاح والتميز";
}

// ================= عبارات الشهادة القابلة للتعديل =================

export const TEXT_FIELDS = [
  { key: "title", label: "عنوان الشهادة", multiline: false },
  { key: "badge", label: "الشارة تحت العنوان", multiline: false },
  { key: "lead", label: "العبارة قبل اسم الطالب", multiline: true },
  { key: "body", label: "النص بعد اسم الطالب", multiline: true },
  { key: "wish", label: "عبارة الختام / الدعاء", multiline: true },
  { key: "teacherRole", label: "صفة الموقّع الأول", multiline: false },
  { key: "principalRole", label: "صفة الموقّع الثاني", multiline: false },
] as const;

export type TextKey = (typeof TEXT_FIELDS)[number]["key"];
export type StageTexts = Record<TextKey, string>;
export type CertificateTexts = Record<CertificateStage, StageTexts>;

export const DEFAULT_TEXTS: CertificateTexts = {
  kids: {
    title: "شهادة تقدير",
    badge: "★ {النوع} ★",
    lead: "نهدي هذه الشهادة بكل فخر إلى {البطل/البطلة}",
    body: "{طالب/طالبة} الصف {الصف}، {السبب}",
    wish: "{أحسنتَ يا بطل/أحسنتِ يا بطلة}! {نفخر بك ونتمنى لك/نفخر بكِ ونتمنى لكِ} دوام التألق",
    teacherRole: "معلم/ة الصف",
    principalRole: "مدير/ة المدرسة",
  },
  formal: {
    title: "شهادة تقدير",
    badge: "{النوع}",
    lead: "تتقدم إدارة {المدرسة} بخالص الشكر وعظيم التقدير إلى {الطالب/الطالبة}",
    body: "{من طلبة/من طالبات} الصف {الصف}، وذلك {السبب} خلال العام الدراسي {العام}",
    wish: "{متمنين له/متمنين لها} دوام التقدم والنجاح والتميز",
    teacherRole: "مربي/ة الصف",
    principalRole: "مدير/ة المدرسة",
  },
};

export const TEXT_PLACEHOLDERS = [
  { token: "{الصف}", help: "اسم الصف" },
  { token: "{السبب}", help: "سبب التقدير حسب نوع الشهادة (أو العبارة الخاصة بالطالب)" },
  { token: "{النوع}", help: "نوع الشهادة، مثل: التفوق الدراسي" },
  { token: "{العام}", help: "العام الدراسي" },
  { token: "{المدرسة}", help: "اسم المدرسة" },
  { token: "{المعلم}", help: "اسم مربي الصف" },
  { token: "{المدير}", help: "اسم مدير المدرسة" },
  { token: "{مذكر/مؤنث}", help: "يختار الكلمة حسب جنس الطالب، مثل {له/لها} أو {الطالب/الطالبة}" },
] as const;

const MAX_TEXT = 400;

function normalizeStageTexts(raw: unknown, stage: CertificateStage): StageTexts {
  const value = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const result = { ...DEFAULT_TEXTS[stage] };
  for (const field of TEXT_FIELDS) {
    const text = value[field.key];
    if (typeof text === "string") result[field.key] = text.replace(/\s+/g, " ").trim().slice(0, MAX_TEXT);
  }
  return result;
}

export function normalizeTexts(raw: unknown): CertificateTexts {
  const value = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return { kids: normalizeStageTexts(value.kids, "kids"), formal: normalizeStageTexts(value.formal, "formal") };
}

export type TextSegment = { text: string; strong?: boolean };
export type TemplateVars = {
  gender: Gender;
  className: string;
  reason: string;
  awardLabel: string;
  academicYear: string;
  school: string;
  teacherName: string;
  managerName: string;
};

/**
 * يحوّل القالب إلى مقاطع نصية. المتغيرات مثل {الصف} تُستبدل بقيمها (الصف والعام بخط عريض)،
 * و{أ/ب} يختار الكلمة الأولى للطالب والثانية للطالبة. أي نص آخر بين أقواس يبقى كما هو.
 */
export function renderTemplate(template: string, vars: TemplateVars): TextSegment[] {
  const segments: TextSegment[] = [];
  const pattern = /\{([^{}]{1,80})\}/g;
  let last = 0;
  for (const match of template.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) segments.push({ text: template.slice(last, index) });
    const token = match[1].trim();
    switch (token) {
      case "الصف": segments.push({ text: vars.className, strong: true }); break;
      case "العام": segments.push({ text: vars.academicYear, strong: true }); break;
      case "السبب": segments.push({ text: vars.reason }); break;
      case "النوع": segments.push({ text: vars.awardLabel }); break;
      case "المدرسة": segments.push({ text: vars.school || "المدرسة" }); break;
      case "المعلم": segments.push({ text: vars.teacherName }); break;
      case "المدير": segments.push({ text: vars.managerName }); break;
      default:
        if (token.includes("/")) {
          const [male, female] = token.split("/");
          segments.push({ text: (vars.gender === "female" ? female ?? male : male).trim() });
        } else {
          segments.push({ text: match[0] });
        }
    }
    last = index + match[0].length;
  }
  if (last < template.length) segments.push({ text: template.slice(last) });
  return segments.filter((segment) => segment.text);
}

export function templateToPlain(template: string, vars: TemplateVars) {
  return renderTemplate(template, vars).map((segment) => segment.text).join("");
}
