import { describe, expect, it } from "vitest";
import { buildSchoolPlan, nameKey } from "./school-import";

describe("buildSchoolPlan", () => {
  const students = [
    { name: "أحمد علي", className: "الأول أ" },
    { name: "خالد حسن", className: "الاول ا" },
    { name: "أحمد علي", className: "الأول أ" },
    { name: "سارة محمود", className: "الخامس ب" },
    { name: "بلا صف", className: "" },
  ];
  const teachers = [
    { name: "محمد  يوسف", classes: ["الأول أ", "الخامس ب"] },
    { name: "ليلى أحمد", classes: ["الأول أ", "السابع ج"] },
    { name: "بلا صفوف", classes: [] },
  ];

  it("merges class spellings, removes duplicates and assigns stages", () => {
    const plan = buildSchoolPlan(students, teachers);
    expect(plan.classes.map((item) => [item.name, item.students.length, item.stage])).toEqual([
      ["الأول أ", 2, "basic"],
      ["الخامس ب", 1, "upper"],
      ["السابع ج", 0, "upper"],
    ]);
    expect(plan.teachers).toEqual([
      { name: "محمد يوسف", classes: ["الأول أ", "الخامس ب"] },
      { name: "ليلى أحمد", classes: ["الأول أ", "السابع ج"] },
    ]);
  });

  it("reports warnings for orphan rows, unknown classes and teachers without classes", () => {
    const text = buildSchoolPlan(students, teachers).warnings.join("\n");
    expect(text).toContain("بلا صف");
    expect(text).toContain("مكرر");
    expect(text).toContain("السابع ج");
    expect(text).toContain("بلا صفوف");
  });

  it("blocks empty files and oversized classes", () => {
    expect(buildSchoolPlan([], []).errors).toHaveLength(2);
    const many = Array.from({ length: 51 }, (_, index) => ({ name: `طالب ${index}`, className: "الثاني أ" }));
    expect(buildSchoolPlan(many, [{ name: "معلم", classes: ["الثاني أ"] }]).errors.join()).toContain("51");
  });

  it("normalises alef and spacing for matching", () => {
    expect(nameKey(" الأول  أ ")).toBe(nameKey("الاول ا"));
  });
});
