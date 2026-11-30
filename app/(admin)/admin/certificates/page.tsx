import { CertificatesWorkspace, type CertificatesQuery } from "@/components/app/certificates-workspace";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "شهادات التقدير" };

export default async function AdminCertificatesPage({ searchParams }: { searchParams: Promise<CertificatesQuery> }) {
  const user = await requireAdmin();
  return <CertificatesWorkspace user={user} query={await searchParams} />;
}
