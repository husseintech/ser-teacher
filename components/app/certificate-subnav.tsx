"use client";

import { Printer, Settings2, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { CERT_TABS, parseCertTab } from "@/lib/certificate-tabs";

const ICONS = { students: Users, settings: Settings2, print: Printer } as const;

/** روابط أقسام الشهادات تحت بند «شهادات التقدير» في القائمة الجانبية، فتُفتح من أي صفحة. */
export function CertificateSubNav({ base, onNavigate }: { base: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const onPage = pathname === base;
  const activeTab = onPage ? parseCertTab(params.get("tab")) : null;
  const teacherId = onPage ? params.get("teacherId") : null;

  return (
    <div className="nav-sub" role="group" aria-label="أقسام شهادات التقدير">
      {CERT_TABS.map((tab) => {
        const Icon = ICONS[tab.value];
        const href = `${base}?${teacherId ? `teacherId=${encodeURIComponent(teacherId)}&` : ""}tab=${tab.value}`;
        return (
          <Link key={tab.value} href={href} className={`nav-sub-link${activeTab === tab.value ? " active" : ""}`} onClick={onNavigate}>
            <Icon size={15} />{tab.label}
          </Link>
        );
      })}
    </div>
  );
}
