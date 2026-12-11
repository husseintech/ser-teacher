import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { buildSchoolTemplate, readSchoolWorkbook } from "./school-import-excel";
import { buildSchoolPlan } from "./school-import";

describe("school excel", () => {
  it("reads students and teachers sheets", async () => {
    const wb = new ExcelJS.Workbook();
    const s = wb.addWorksheet("الطلاب");
    s.addRow(["اسم الطالب", "الصف"]);
    s.addRow(["أحمد علي", "الأول أ"]);
    s.addRow(["سامي خالد", "الخامس ب"]);
    const t = wb.addWorksheet("المعلمون");
    t.addRow(["اسم المعلم", "الصف 1", "الصف 2"]);
    t.addRow(["محمد", "الأول أ", "الخامس ب"]);
    const parsed = readSchoolWorkbook(wb);
    expect(parsed.problems).toEqual([]);
    expect(parsed.students).toHaveLength(2);
    expect(parsed.teachers[0].classes).toEqual(["الأول أ", "الخامس ب"]);
    const plan = buildSchoolPlan(parsed.students, parsed.teachers);
    expect(plan.errors).toEqual([]);
    expect(plan.classes.map((c) => c.stage)).toEqual(["basic", "upper"]);
  });
  it("template has headers only and reads back as empty", async () => {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await buildSchoolTemplate() as never);
    const parsed = readSchoolWorkbook(wb);
    expect(parsed.problems).toEqual([]);
    expect(parsed.students).toHaveLength(0);
  });
});
