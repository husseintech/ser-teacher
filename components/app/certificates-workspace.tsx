import { count, eq, and } from "drizzle-orm";
import { Award, Printer, Settings2, Users } from "lucide-react";
import Link from "next/link";
import { CertificatesPrint } from "@/components/app/certificates-print";
import { CertificatesSettings } from "@/components/app/certificates-settings";
import { CertificatesStudents } from "@/components/app/certificates-students";
import { getDb } from "@/db";
import { awardCertificates } from "@/db/schema";
import type { User } from "@/db/schema";
import { certificatesPath, getTeacherProfile } from "@/lib/certificate-data";
import { CERT_TABS, parseCertTab, parseSettingsSection } from "@/lib/certificate-tabs";

export type CertificatesQuery = { teacherId?: string; class?: string; tab?: string; section?: string };

const TAB_ICONS = { students: Users, settings: Settings2, print: Printer } as const;

/** إطار صفحة الشهادات: عنوان + شريط أقسام ثابت + القسم المختار فقط. */
export async function CertificatesWorkspace({ user, query }: { user: User; query: CertificatesQuery }) {
  const isAdmin = user.role === "admin";
  const { profile } = await getTeacherProfile(user, query.teacherId);
  if (!profile) return <div className="empty-state">لا يوجد معلم في هذا الحساب.</div>;

  const tab = parseCertTab(query.tab);
  const base = `${certificatesPath(user)}?teacherId=${profile.id}`;
  const [{ total }] = await getDb()
    .select({ total: count() })
    .from(awardCertificates)
    .where(and(eq(awardCertificates.userId, user.id), eq(awardCertificates.teacherProfileId, profile.id)));

  return (
    <>
      <header className="page-header">
        <div>
          {isAdmin ? <span className="eyebrow">حساب مدير النظام</span> : null}
          <h1>شهادات التقدير</h1>
          <p>أضف الطلاب، اضبط التصميم والعبارات، ثم اطبع. تصميم طفولي للصفوف 1–4 وتصميم رسمي للصفوف 5 فما فوق.</p>
        </div>
        <div className="header-actions">
          <span className="badge"><Award size={14} style={{ marginInlineEnd: 5 }} />{total} شهادة</span>
        </div>
      </header>

      <nav className="cert-tabbar" aria-label="أقسام شهادات التقدير">
        {CERT_TABS.map((item, index) => {
          const Icon = TAB_ICONS[item.value];
          return (
            <Link key={item.value} href={`${base}&tab=${item.value}`} className={`cert-tab${tab === item.value ? " active" : ""}`} aria-current={tab === item.value ? "page" : undefined}>
              <span className="cert-tab-number">{index + 1}</span>
              <span className="cert-tab-text"><b>{item.label}</b><small>{item.hint}</small></span>
              <Icon size={18} className="cert-tab-icon" />
            </Link>
          );
        })}
      </nav>

      {tab === "students" ? <CertificatesStudents user={user} profile={profile} base={base} activeClass={query.class} /> : null}
      {tab === "settings" ? <CertificatesSettings user={user} profile={profile} section={parseSettingsSection(query.section)} /> : null}
      {tab === "print" ? <CertificatesPrint userId={user.id} profile={profile} base={base} activeClass={query.class} /> : null}
    </>
  );
}
