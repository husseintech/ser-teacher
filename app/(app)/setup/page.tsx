import { SetupWorkspace, type SetupQuery } from "@/components/setup/setup-workspace";
import { requireTeacher } from "@/lib/auth";

export const metadata = { title: "بياناتي وصفوفي" };

export default async function SetupPage({ searchParams }: { searchParams: Promise<SetupQuery> }) {
  const user = await requireTeacher();
  return <SetupWorkspace user={user} query={await searchParams} />;
}
