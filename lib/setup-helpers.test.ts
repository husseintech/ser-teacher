import { describe, expect, it } from "vitest";
import { buildClassNames, GRADE_NAMES, parseRosterPaste, splitList, stageForClassName } from "./setup-helpers";
import { parseGradeLevel } from "./certificates";

describe("splitList", () => {
  it("splits on lines and Arabic/Latin commas and removes duplicates", () => {
    expect(splitList("اللغة العربية، الرياضيات\nالعلوم, الرياضيات\n  \nx")).toEqual(["اللغة العربية", "الرياضيات", "العلوم"]);
  });
});

describe("class names", () => {
  it("every generated grade name is parsed back to its grade number", () => {
    GRADE_NAMES.forEach((label, index) => expect(parseGradeLevel(`${label} أ`)).toBe(index + 1));
  });
  it("builds grade × section combinations in grade order", () => {
    expect(buildClassNames([5, 4], ["أ", "ب"])).toEqual(["الرابع أ", "الرابع ب", "الخامس أ", "الخامس ب"]);
    expect(buildClassNames([1], [])).toEqual(["الأول"]);
  });
  it("assigns the gradebook stage from the grade number", () => {
    expect(stageForClassName("الرابع ب")).toBe("basic");
    expect(stageForClassName("الخامس أ")).toBe("upper");
    expect(stageForClassName("صف غير مفهوم")).toBe("upper");
  });
});

describe("parseRosterPaste", () => {
  it("removes numbering and duplicates and reads a tab-separated class column", () => {
    const entries = parseRosterPaste("1. أحمد علي\n٢) خالد  حسن\nسارة محمود\tالخامس ب\nأحمد علي\nx", "الرابع أ");
    expect(entries).toEqual([
      { name: "أحمد علي", className: "الرابع أ" },
      { name: "خالد حسن", className: "الرابع أ" },
      { name: "سارة محمود", className: "الخامس ب" },
    ]);
  });
});
