import { CertificatesWorkspace, type CertificatesQuery } from "@/components/app/certificates-workspace";
import { requireTeacher } from "@/lib/auth";

export const metadata = { title: "شهادات التقدير" };

export default async function CertificatesPage({ searchParams }: { searchParams: Promise<CertificatesQuery> }) {
  const user = await requireTeacher();
  return <CertificatesWorkspace user={user} query={await searchParams} />;
}
