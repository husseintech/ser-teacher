import { describe, expect, it } from "vitest";
import { awardReasonText, normalizeSettings, normalizeTexts, renderTemplate, templateToPlain, parseAwardType, parseGender, parseGradeLevel, stageForClass } from "./certificates";

describe("parseGradeLevel", () => {
  it("reads Arabic ordinal class names", () => {
    expect(parseGradeLevel("الأول أ")).toBe(1);
    expect(parseGradeLevel("الصف الثاني")).toBe(2);
    expect(parseGradeLevel("الثالث/ب")).toBe(3);
    expect(parseGradeLevel("الرابع")).toBe(4);
    expect(parseGradeLevel("الخامس أ")).toBe(5);
    expect(parseGradeLevel("العاشر")).toBe(10);
  });

  it("handles compound ordinals before simple ones", () => {
    expect(parseGradeLevel("الحادي عشر علمي")).toBe(11);
    expect(parseGradeLevel("الثاني عشر")).toBe(12);
  });

  it("reads Latin and Arabic-Indic digits", () => {
    expect(parseGradeLevel("صف 3 ب")).toBe(3);
    expect(parseGradeLevel("٤ أ")).toBe(4);
    expect(parseGradeLevel("7")).toBe(7);
  });

  it("returns null when unknown", () => {
    expect(parseGradeLevel("")).toBeNull();
    expect(parseGradeLevel("شعبة النخبة")).toBeNull();
  });
});

describe("stageForClass", () => {
  it("uses the kids design for grades 1–4 and formal above", () => {
    expect(stageForClass("الأول")).toBe("kids");
    expect(stageForClass("الرابع ب")).toBe("kids");
    expect(stageForClass("الخامس")).toBe("formal");
    expect(stageForClass("غير معروف")).toBe("formal");
  });
});

describe("parsers", () => {
  it("parses award types from free Arabic text", () => {
    expect(parseAwardType("")).toBe("excellence");
    expect(parseAwardType("حسن السلوك")).toBe("behavior");
    expect(parseAwardType("التحسن")).toBe("improvement");
    expect(parseAwardType("الأدب")).toBe("manners");
    expect(parseAwardType("الانضباط")).toBe("discipline");
  });

  it("parses gender", () => {
    expect(parseGender("أنثى")).toBe("female");
    expect(parseGender("ذكر")).toBe("male");
    expect(parseGender("", "female")).toBe("female");
  });

  it("produces gendered wording", () => {
    expect(awardReasonText({ awardType: "excellence", gender: "female", stage: "formal" })).toContain("لتفوقها");
    expect(awardReasonText({ awardType: "excellence", gender: "male", stage: "formal" })).toContain("لتفوقه");
  });

  it("normalizes invalid settings to defaults", () => {
    const settings = normalizeSettings({ kidsDesign: "formal-gold", formalDesign: "nope", stateLogoMode: "flag" });
    expect(settings.kidsDesign).toBe("kids-stars");
    expect(settings.formalDesign).toBe("formal-gold");
    expect(settings.stateLogoMode).toBe("flag");
  });
});

describe("renderTemplate", () => {
  const vars = { gender: "female" as const, className: "الرابع أ", reason: "لتفوقها", awardLabel: "التفوق الدراسي", academicYear: "2026/2027", school: "مدرسة النور", teacherName: "أحمد", managerName: "حسين" };

  it("replaces variables and picks gendered words", () => {
    const plain = templateToPlain("{من طلبة/من طالبات} الصف {الصف} {السبب} {متمنين له/متمنين لها}", vars);
    expect(plain).toBe("من طالبات الصف الرابع أ لتفوقها متمنين لها");
  });

  it("bolds class and year and keeps unknown tokens", () => {
    const segments = renderTemplate("الصف {الصف} {مجهول}", vars);
    expect(segments.find((s) => s.text === "الرابع أ")?.strong).toBe(true);
    expect(segments.map((s) => s.text).join("")).toContain("{مجهول}");
  });

  it("falls back to defaults for missing texts", () => {
    const texts = normalizeTexts({ formal: { title: "  شهادة شكر  " } });
    expect(texts.formal.title).toBe("شهادة شكر");
    expect(texts.kids.title).toBe("شهادة تقدير");
  });
});
