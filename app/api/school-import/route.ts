import ExcelJS from "exceljs";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { Readable } from "stream";
import { writeAuditLog } from "@/lib/audit";
import { getCurrentUser } from "@/lib/auth";
import { buildSchoolPlan } from "@/lib/school-import";
import { commitSchoolPlan, describeSchoolPlan } from "@/lib/school-import-db";
import { readSchoolWorkbook } from "@/lib/school-import-excel";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const fail = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

/** mode=preview يفحص الملف ويعرض ملخصًا فقط، و mode=commit يحفظ البيانات. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("يلزم تسجيل الدخول.", 401);
  if (user.role === "admin") return fail("هذه الصفحة لحسابات المعلمين.", 403);

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return fail("تعذر قراءة ملف الإرسال.");
  }
  const file = formData.get("file");
  if (!(file instanceof File) || !file.size) return fail("اختر ملف إكسل (.xlsx) أولًا.");
  if (file.size > 5 * 1024 * 1024) return fail("حجم الملف كبير جدًا (الحد 5 ميغابايت).");
  const mode = formData.get("mode") === "commit" ? "commit" : "preview";

  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.read(Readable.from([Buffer.from(await file.arrayBuffer())]));
  } catch {
    return fail("تعذر فتح الملف. تأكد أنه بصيغة .xlsx (وليس .xls أو .csv).");
  }

  const parsed = readSchoolWorkbook(workbook);
  if (parsed.problems.length) return fail(parsed.problems.join(" "));
  const plan = buildSchoolPlan(parsed.students, parsed.teachers);
  if (plan.errors.length) return NextResponse.json({ ok: false, message: plan.errors.join(" "), errors: plan.errors, warnings: plan.warnings }, { status: 400 });

  if (mode === "preview") {
    const summary = await describeSchoolPlan(user.id, plan);
    return NextResponse.json({ ok: true, mode, summary, warnings: plan.warnings });
  }

  try {
    const result = await commitSchoolPlan(user.id, plan);
    await writeAuditLog(user, "school_imported", "استيراد المدرسة من إكسل", result);
    for (const path of ["/setup", "/gradebooks", "/attendance", "/dashboard"]) revalidatePath(path);
    return NextResponse.json({ ok: true, mode, result, warnings: plan.warnings });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "تعذر حفظ بيانات المدرسة. لم يُحفظ شيء.", 500);
  }
}
