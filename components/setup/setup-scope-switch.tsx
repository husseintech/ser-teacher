import { School, UserRound } from "lucide-react";
import Link from "next/link";

/** تبديل بين إعداد معلم واحد وإعداد المدرسة كاملة. */
export function SetupScopeSwitch({ active, teacherId }: { active: "teacher" | "school"; teacherId?: string }) {
  return (
    <div className="cert-segmented" style={{ maxWidth: 360, marginBottom: 0 }} role="tablist" aria-label="نطاق الإعداد">
      <Link className={`cert-segment${active === "teacher" ? " active" : ""}`} role="tab" aria-selected={active === "teacher"} href={teacherId ? `/setup?teacherId=${teacherId}` : "/setup"}><UserRound size={16} />معلم واحد</Link>
      <Link className={`cert-segment${active === "school" ? " active" : ""}`} role="tab" aria-selected={active === "school"} href="/setup/school"><School size={16} />المدرسة كاملة</Link>
    </div>
  );
}
