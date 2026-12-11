import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { buildSchoolTemplate } from "@/lib/school-import-excel";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, message: "يلزم تسجيل الدخول." }, { status: 401 });
  const buffer = await buildSchoolTemplate();
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="school-template.xlsx"; filename*=UTF-8''${encodeURIComponent("نموذج-بيانات-المدرسة.xlsx")}`,
      "Cache-Control": "no-store",
    },
  });
}
