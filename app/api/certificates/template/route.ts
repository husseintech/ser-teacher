import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getTeacherProfile, profileSettings, signatureDefaults } from "@/lib/certificate-data";
import { AWARD_TYPES } from "@/lib/certificates";

export const dynamic = "force-dynamic";

const NAVY = "FF0F2C3D";
const GOLD = "FFD4AD52";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, message: "يلزم تسجيل الدخول." }, { status: 401 });
  const teacherId = new URL(request.url).searchParams.get("teacherId");
  const { profile } = await getTeacherProfile(user, teacherId);
  const defaults = profile ? signatureDefaults(user, profile, profileSettings(profile)) : null;
  const teacherName = defaults?.teacherName ?? "";
  const principal = defaults?.principalName ?? "";

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "SER Teacher";
  const sheet = workbook.addWorksheet("الشهادات", { views: [{ rightToLeft: true, state: "frozen", ySplit: 1 }] });
  sheet.columns = [
    { header: "اسم الطالب", key: "student", width: 32 },
    { header: "الصف", key: "class", width: 14 },
    { header: "اسم مربي الصف", key: "teacher", width: 26 },
    { header: "اسم مدير المدرسة", key: "manager", width: 26 },
    { header: "نوع الشهادة (اختياري)", key: "type", width: 24 },
    { header: "الجنس (اختياري)", key: "gender", width: 16 },
  ];
  const header = sheet.getRow(1);
  header.height = 26;
  header.eachCell((cell, column) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 12, name: "Arial" };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: column <= 4 ? NAVY : "FF4F6B7A" } };
    cell.alignment = { horizontal: "center", vertical: "middle" };
    cell.border = { bottom: { style: "medium", color: { argb: GOLD } } };
  });

  const samples = [
    ["محمد أحمد علي", "الثالث أ", teacherName, principal, "التفوق الدراسي", "ذكر"],
    ["يوسف خالد محمود", "السادس ب", teacherName, principal, "حسن السلوك", "ذكر"],
    ["سارة محمود حسن", "الرابع أ", teacherName, principal, "", "أنثى"],
  ];
  samples.forEach((row) => sheet.addRow(row));

  const typeList = `"${AWARD_TYPES.map((item) => item.label).join(",")}"`;
  for (let row = 2; row <= 400; row += 1) {
    sheet.getCell(`E${row}`).dataValidation = { type: "list", allowBlank: true, formulae: [typeList], showErrorMessage: false };
    sheet.getCell(`F${row}`).dataValidation = { type: "list", allowBlank: true, formulae: ['"ذكر,أنثى"'], showErrorMessage: false };
    for (const column of ["A", "B", "C", "D", "E", "F"]) {
      const cell = sheet.getCell(`${column}${row}`);
      cell.alignment = { horizontal: column === "A" ? "right" : "center", vertical: "middle" };
      cell.font = { name: "Arial", size: 12 };
    }
  }

  const help = workbook.addWorksheet("تعليمات", { views: [{ rightToLeft: true }] });
  help.getColumn(1).width = 110;
  [
    "طريقة تعبئة ملف شهادات التقدير",
    "1) اكتب في ورقة (الشهادات) اسم الطالب والصف في كل سطر. احذف الأمثلة الثلاثة قبل الرفع.",
    "2) اكتب الصف بالشكل المعتاد مثل: الأول أ، الثاني، الرابع ب، 5، السادس. يُختار التصميم تلقائيًا:",
    "   • الصفوف من الأول إلى الرابع: تصميم أطفال ملوّن.   • من الخامس فما فوق: تصميم رسمي.",
    "3) اسم مربي الصف واسم المدير: إن تركتهما فارغين يُستخدم اسمك واسم المدير المحفوظ في إعدادات الشهادات.",
    "4) نوع الشهادة اختياري؛ إن تُرك فارغًا تُعتبر الشهادة (للتفوق الدراسي). الأنواع المتاحة:",
    `   ${AWARD_TYPES.map((item) => item.label).join(" · ")}`,
    "5) الجنس اختياري (ذكر/أنثى) ويُستخدم لضبط صياغة الشهادة (الطالب/الطالبة، لتفوقه/لتفوقها).",
    "6) احفظ الملف بصيغة .xlsx ثم ارفعه من صفحة شهادات التقدير في الموقع.",
  ].forEach((line, index) => {
    const cell = help.getCell(`A${index + 1}`);
    cell.value = line;
    cell.font = { name: "Arial", size: index === 0 ? 15 : 12, bold: index === 0, color: index === 0 ? { argb: NAVY } : undefined };
    cell.alignment = { horizontal: "right", wrapText: true };
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return new NextResponse(new Uint8Array(buffer as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="certificates-template.xlsx"; filename*=UTF-8''${encodeURIComponent("نموذج-شهادات-التقدير.xlsx")}`,
      "Cache-Control": "no-store",
    },
  });
}
