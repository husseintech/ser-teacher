import { SetupSchool } from "@/components/setup/setup-school";
import { requireTeacher } from "@/lib/auth";

export const metadata = { title: "إعداد المدرسة كاملة" };

export default async function SetupSchoolPage() {
  const user = await requireTeacher();
  return <SetupSchool user={user} />;
}
