import ExcelJS from "exceljs";
import type { StudentInput, TeacherInput } from "./school-import";

const NAVY = "FF0F2C3D";
const GOLD = "FFD4AD52";
const TEACHER_CLASS_COLUMNS = 12;

export function cellText(row: ExcelJS.Row, column?: number) {
  if (!column) return "";
  const value = row.getCell(column).value as unknown;
  if (value === null || value === undefined) return "";
  if (typeof value === "object") {
    const rich = value as { richText?: Array<{ text: string }>; text?: string; result?: unknown };
    if (rich.richText) return rich.richText.map((part) => part.text).join("").trim();
    if (rich.text) return String(rich.text).trim();
    if (rich.result !== undefined) return String(rich.result).trim();
  }
  return String(value).trim();
}

function isStudentHeader(text: string) {
  return text.includes("الطالب") || text.includes("الاسم") || text === "اسم";
}
function isClassHeader(text: string) {
  return text.includes("الصف") || text.includes("الشعبة");
}

/** يقرأ ورقتي الطلاب والمعلمين. يعيد مشاكل القراءة نصًا عربيًا إن لم تُفهم البنية. */
export function readSchoolWorkbook(workbook: ExcelJS.Workbook): { students: StudentInput[]; teachers: TeacherInput[]; problems: string[] } {
  const problems: string[] = [];
  const sheets = workbook.worksheets.filter((sheet) => !sheet.name.includes("تعليمات"));
  const studentSheet = sheets.find((sheet) => sheet.name.includes("طلاب")) ?? sheets[0];
  const teacherSheet = sheets.find((sheet) => sheet.name.includes("معلم")) ?? sheets.find((sheet) => sheet !== studentSheet);

  const students: StudentInput[] = [];
  if (!studentSheet) problems.push("لم نجد ورقة الطلاب في الملف.");
  else {
    let headerRow = 0;
    let nameColumn = 0;
    let classColumn = 0;
    for (let rowNumber = 1; rowNumber <= Math.min(5, studentSheet.rowCount) && !headerRow; rowNumber += 1) {
      let name = 0;
      let cls = 0;
      studentSheet.getRow(rowNumber).eachCell((cell, column) => {
        const text = String(cell.value ?? "").trim().replace(/\s+/g, " ");
        if (!name && isStudentHeader(text)) name = column;
        else if (!cls && isClassHeader(text)) cls = column;
      });
      if (name && cls) {
        headerRow = rowNumber;
        nameColumn = name;
        classColumn = cls;
      }
    }
    if (!headerRow) problems.push("في ورقة الطلاب لم نجد العمودين (اسم الطالب) و(الصف). حمّل النموذج الجاهز.");
    else {
      studentSheet.eachRow((row, rowNumber) => {
        if (rowNumber <= headerRow) return;
        students.push({ name: cellText(row, nameColumn), className: cellText(row, classColumn) });
      });
    }
  }

  const teachers: TeacherInput[] = [];
  if (!teacherSheet) problems.push("لم نجد ورقة المعلمين في الملف.");
  else {
    teacherSheet.eachRow((row, rowNumber) => {
      const name = cellText(row, 1);
      if (rowNumber === 1 && (name.includes("المعلم") || name.includes("اسم"))) return;
      if (!name) return;
      const classes: string[] = [];
      for (let column = 2; column <= Math.max(row.cellCount, TEACHER_CLASS_COLUMNS + 1); column += 1) {
        const value = cellText(row, column);
        if (value) classes.push(value);
      }
      teachers.push({ name, classes });
    });
  }
  return { students, teachers, problems };
}

function styleHeader(row: ExcelJS.Row, fill = NAVY) {
  row.height = 26;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 12, name: "Arial" };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: fill } };
    cell.alignment = { horizontal: "center", vertical: "middle" };
    cell.border = { bottom: { style: "medium", color: { argb: GOLD } } };
  });
}

export async function buildSchoolTemplate() {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "SER Teacher";

  const studentsSheet = workbook.addWorksheet("الطلاب", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
  studentsSheet.columns = [
    { header: "اسم الطالب", key: "name", width: 38 },
    { header: "الصف", key: "class", width: 16 },
  ];
  styleHeader(studentsSheet.getRow(1));

  const teachersSheet = workbook.addWorksheet("المعلمون", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1, xSplit: 1 }] });
  teachersSheet.columns = [
    { header: "اسم المعلم", key: "name", width: 32 },
    ...Array.from({ length: TEACHER_CLASS_COLUMNS }, (_, index) => ({ header: `الصف ${index + 1}`, key: `c${index + 1}`, width: 14 })),
  ];
  styleHeader(teachersSheet.getRow(1));
  teachersSheet.getRow(1).getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF4F6B7A" } };

  for (const sheet of [studentsSheet, teachersSheet]) {
    for (let row = 2; row <= 400; row += 1) {
      for (let column = 1; column <= (sheet === studentsSheet ? 2 : TEACHER_CLASS_COLUMNS + 1); column += 1) {
        const cell = sheet.getCell(row, column);
        cell.alignment = { horizontal: column === 1 && sheet === studentsSheet ? "right" : "center", vertical: "middle" };
        cell.font = { name: "Arial", size: 12 };
      }
    }
  }

  const help = workbook.addWorksheet("تعليمات", { views: [{ rightToLeft: true }] });
  help.getColumn(1).width = 110;
  [
    "طريقة تعبئة ملف المدرسة",
    "ورقة (الطلاب): اكتب في كل سطر اسم طالب واحد وبجانبه صفه، مثل: أحمد محمد علي ← الأول أ. اكتب كل طلاب المدرسة وكل صفوفها.",
    "ورقة (المعلمون): اكتب اسم المعلم في العمود الأول، وفي الخلايا المجاورة اسم كل صف يدرّسه (صف في كل خلية). مثال: محمد يوسف ← الأول أ ← الأول ب ← الثاني أ.",
    "اكتب أسماء الصفوف بنفس الشكل في الورقتين (الأول أ، الثاني ب ...). الفرق بين (أ) و(ا) والمسافات الزائدة لا يضرّ.",
    "عند الرفع ينشئ الموقع ملف معلم لكل اسم، وصفوفه، ويضيف إلى كل صف طلابه. ثم تختار من الموقع المواد التي يدرّسها كل معلم لكل صف.",
    "يُحدَّد دفتر العلامات تلقائيًا: الصفوف من الأول إلى الرابع للمرحلة الأساسية، والخامس فما فوق للمرحلة الأعلى.",
    "الحد الأعلى 50 طالبًا للصف الواحد، و3000 طالب و100 معلم في الملف. يمكنك رفع الملف أكثر من مرة؛ الموجود لا يتكرر.",
    "احفظ الملف بصيغة .xlsx ثم ارفعه من صفحة (بياناتي وصفوفي) في الموقع.",
  ].forEach((line, index) => {
    const cell = help.getCell(`A${index + 1}`);
    cell.value = line;
    cell.font = { name: "Arial", size: index === 0 ? 15 : 12, bold: index === 0, color: index === 0 ? { argb: NAVY } : undefined };
    cell.alignment = { horizontal: "right", wrapText: true };
  });

  return Buffer.from(await workbook.xlsx.writeBuffer());
}
