import ExcelJS from "exceljs";
import { asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { Readable } from "stream";
import { getDb } from "@/db";
import { awardCertificates, teacherProfiles } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

type CertificateKind = "student" | "class" | "teacher" | "manager";

function normalizeHeader(value: unknown) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function resolveHeaderKind(header: string): CertificateKind | null {
  const value = header.trim();
  if (!value) return null;
  if (value.includes("مدير")) return "manager";
  if (value.includes("مربي") || value.includes("المعلم") || value.includes("الأستاذ")) return "teacher";
  if (value.includes("الطالب")) return "student";
  if (value.includes("الصف")) return "class";
  return null;
}

function cellValue(row: ExcelJS.Row, column: number) {
  if (!column) return "";
  const cell = row.getCell(column);
  const value = cell?.value;
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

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
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, message: "يجب رفع ملف إكسل (.xlsx) يحتوي على بيانات الشهادات." }, { status: 400 });
  }

  const teacherId = typeof formData.get("teacherId") === "string" ? (formData.get("teacherId") as string) : "";
  const academicYear = typeof formData.get("academicYear") === "string" && (formData.get("academicYear") as string).trim() ? (formData.get("academicYear") as string).trim() : "2026/2027";
  const reason = typeof formData.get("reason") === "string" && (formData.get("reason") as string).trim() ? (formData.get("reason") as string).trim() : "";

  const db = getDb();
  const teacherRows = await db.select().from(teacherProfiles).where(eq(teacherProfiles.userId, user.id)).orderBy(asc(teacherProfiles.createdAt));
  const profile = teacherRows.find((item) => item.id === teacherId) ?? teacherRows[0];
  if (!profile) return NextResponse.json({ ok: false, message: "لا يوجد معلم." }, { status: 404 });

  const bytes = Buffer.from(await file.arrayBuffer());
  const stream = Readable.from([bytes]);
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.read(stream);

  const created: Array<{
    id: string;
    studentName: string;
    className: string;
    teacherName: string;
    managerName: string;
  }> = [];

  let processedSheets = 0;
  const seenCertificates = new Set<string>();
  const candidates: Array<{
    userId: string;
    teacherProfileId: string;
    studentName: string;
    className: string;
    teacherName: string;
    managerName: string;
    academicYear: string;
    reason: string;
  }> = [];

  for (const worksheet of workbook.worksheets) {
    const headerRow = worksheet.getRow(1);
    const headerMap = new Map<CertificateKind, number>();
    headerRow.eachCell((cell, column) => {
      const kind = resolveHeaderKind(normalizeHeader(cell.value));
      if (kind && !headerMap.has(kind)) headerMap.set(kind, column);
    });

    const hasAnyHeader = ["student", "class", "teacher", "manager"].some((kind) => headerMap.has(kind as CertificateKind));
    if (!hasAnyHeader) continue;

    processedSheets += 1;
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const studentName = cellValue(row, headerMap.get("student") ?? 0).trim();
      const className = cellValue(row, headerMap.get("class") ?? 0).trim();
      const teacherName = cellValue(row, headerMap.get("teacher") ?? 0).trim();
      const managerName = cellValue(row, headerMap.get("manager") ?? 0).trim();

      if (!studentName && !className && !teacherName && !managerName) return;

      if (!studentName || !className || !teacherName || !managerName) return;

      const certificateKey = `${studentName}|${className}|${teacherName}|${managerName}`;
      if (seenCertificates.has(certificateKey)) return;
      seenCertificates.add(certificateKey);

      candidates.push({ userId: user.id, teacherProfileId: profile.id, studentName, className, teacherName, managerName, academicYear, reason });
    });
  }

  for (const candidate of candidates) {
    const [inserted] = await db
      .insert(awardCertificates)
      .values({
        userId: candidate.userId,
        teacherProfileId: candidate.teacherProfileId,
        studentName: candidate.studentName,
        className: candidate.className,
        teacherName: candidate.teacherName,
        managerName: candidate.managerName,
        academicYear: candidate.academicYear,
        reason: candidate.reason,
      })
      .returning({ id: awardCertificates.id, studentName: awardCertificates.studentName, className: awardCertificates.className, teacherName: awardCertificates.teacherName, managerName: awardCertificates.managerName });
    created.push(inserted);
  }

  if (!processedSheets) {
    return NextResponse.json({ ok: false, message: "تعذر العثور على أعمدة الشهادات في ملف الإكسل. الأعمدة المتوقعة: اسم الطالب، الصف، اسم مربي الصف، اسم مدير المدرسة." }, { status: 400 });
  }

  if (!created.length) {
    return NextResponse.json({ ok: false, message: "لم تتمكن من إنشاء شهادات من ملف الإكسل. تأكد من صحة الأعمدة والمحتوى." }, { status: 400 });
  }

  return NextResponse.json({ ok: true, created, processedSheets });
}
