import ExcelJS from "exceljs";
import { and, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { Readable } from "stream";
import { getDb } from "@/db";
import { awardCertificates } from "@/db/schema";
import { writeAuditLog } from "@/lib/audit";
import { getCurrentUser } from "@/lib/auth";
import { getTeacherProfile, profileSettings } from "@/lib/certificate-data";
import { parseAwardType, parseGender } from "@/lib/certificates";

export const dynamic = "force-dynamic";

type Column = "student" | "class" | "teacher" | "manager" | "type" | "gender";

function resolveHeader(raw: unknown): Column | null {
  const value = String(raw ?? "").trim().replace(/\s+/g, " ");
  if (!value) return null;
  if (value.includes("مدير")) return "manager";
  if (value.includes("مربي") || value.includes("المعلم") || value.includes("الأستاذ") || value.includes("المربي")) return "teacher";
  if (value.includes("نوع") || value.includes("سبب")) return "type";
  if (value.includes("الجنس") || value === "جنس") return "gender";
  if (value.includes("الطالب") || value.includes("الاسم") || value === "اسم") return "student";
  if (value.includes("الصف") || value.includes("الشعبة")) return "class";
  return null;
}

function cellText(row: ExcelJS.Row, column?: number) {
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

const SAMPLE_NAMES = new Set(["محمد أحمد علي", "يوسف خالد محمود", "سارة محمود حسن"]);

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, message: "يلزم تسجيل الدخول." }, { status: 401 });
  if (user.role === "admin") return NextResponse.json({ ok: false, message: "هذه الأداة للمعلمين." }, { status: 403 });

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ ok: false, message: "تعذر قراءة ملف الإرسال." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File) || !file.size) {
    return NextResponse.json({ ok: false, message: "يجب رفع ملف إكسل (.xlsx) يحتوي على بيانات الشهادات." }, { status: 400 });
  }
  if (file.size > 4 * 1024 * 1024) return NextResponse.json({ ok: false, message: "حجم الملف كبير جدًا (الحد 4 ميغابايت)." }, { status: 400 });

  const field = (key: string) => (typeof formData.get(key) === "string" ? String(formData.get(key)).trim() : "");
  const { profile } = await getTeacherProfile(user.id, field("teacherId"));
  if (!profile) return NextResponse.json({ ok: false, message: "لا يوجد معلم." }, { status: 404 });
  const settings = profileSettings(profile);
  const academicYear = field("academicYear") || profile.academicYear;
  const defaultType = parseAwardType(field("awardType"));
  const defaultGender = parseGender(field("gender"), settings.defaultGender);
  const replaceClasses = field("replace") === "on";

  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.read(Readable.from([Buffer.from(await file.arrayBuffer())]));
  } catch {
    return NextResponse.json({ ok: false, message: "تعذر فتح الملف. تأكد أنه ملف Excel بصيغة .xlsx (وليس .xls أو .csv)." }, { status: 400 });
  }

  const candidates: Array<typeof awardCertificates.$inferInsert> = [];
  const seen = new Set<string>();
  let skipped = 0;
  let processedSheets = 0;

  for (const worksheet of workbook.worksheets) {
    // نبحث عن سطر العناوين ضمن أول 5 أسطر (قد يضيف المعلم عنوانًا أعلى الجدول).
    let headerRowNumber = 0;
    let headerMap = new Map<Column, number>();
    for (let rowNumber = 1; rowNumber <= Math.min(5, worksheet.rowCount); rowNumber += 1) {
      const map = new Map<Column, number>();
      worksheet.getRow(rowNumber).eachCell((cell, column) => {
        const kind = resolveHeader(cell.value);
        if (kind && !map.has(kind)) map.set(kind, column);
      });
      if (map.has("student")) {
        headerRowNumber = rowNumber;
        headerMap = map;
        break;
      }
    }
    if (!headerRowNumber) continue;
    processedSheets += 1;

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber <= headerRowNumber) return;
      const studentName = cellText(row, headerMap.get("student")).replace(/\s+/g, " ");
      const className = cellText(row, headerMap.get("class")).replace(/\s+/g, " ");
      if (!studentName && !className) return;
      if (SAMPLE_NAMES.has(studentName)) return; // أمثلة النموذج
      if (!studentName || !className) {
        skipped += 1;
        return;
      }
      const key = `${studentName}|${className}`;
      if (seen.has(key)) return;
      seen.add(key);
      candidates.push({
        userId: user.id,
        teacherProfileId: profile.id,
        studentName: studentName.slice(0, 120),
        className: className.slice(0, 60),
        teacherName: (cellText(row, headerMap.get("teacher")) || profile.name).slice(0, 120),
        managerName: (cellText(row, headerMap.get("manager")) || settings.principalName).slice(0, 120),
        academicYear,
        awardType: parseAwardType(cellText(row, headerMap.get("type")), defaultType),
        gender: parseGender(cellText(row, headerMap.get("gender")), defaultGender),
      });
    });
  }

  if (!processedSheets) {
    return NextResponse.json({ ok: false, message: "لم نجد عمود (اسم الطالب) في الملف. حمّل النموذج الجاهز من الموقع واملأه ثم ارفعه." }, { status: 400 });
  }
  if (!candidates.length) {
    return NextResponse.json({ ok: false, message: "لا توجد أسماء طلاب في الملف. تأكد من تعبئة عمودي اسم الطالب والصف." }, { status: 400 });
  }
  if (candidates.length > 1500) return NextResponse.json({ ok: false, message: "الحد الأقصى 1500 شهادة في الملف الواحد." }, { status: 400 });

  const db = getDb();
  if (replaceClasses) {
    const classNames = [...new Set(candidates.map((item) => item.className))];
    await db
      .delete(awardCertificates)
      .where(and(eq(awardCertificates.userId, user.id), eq(awardCertificates.teacherProfileId, profile.id), inArray(awardCertificates.className, classNames)));
  }
  for (let start = 0; start < candidates.length; start += 200) {
    await db.insert(awardCertificates).values(candidates.slice(start, start + 200));
  }

  await writeAuditLog(user, "certificates_uploaded", "رفع ملف شهادات التقدير", { teacherId: profile.id, count: candidates.length, skipped });
  const classes = [...new Set(candidates.map((item) => item.className))];
  return NextResponse.json({ ok: true, count: candidates.length, skipped, classes });
}
