type Profile = { schoolName: string; schoolNationalId: string; directorate: string; academicYear: string; schoolLogo?: string | null };
type AwardCertificateData = { id: string; studentName: string; className: string; teacherName: string; managerName: string; academicYear: string; reason: string };

export function AwardCertificate({ certificate, profile }: { certificate: AwardCertificateData; profile: Profile }) {
  const schoolLogo = profile.schoolLogo;

  return (
    <article className="print-page award-certificate" aria-label="شهادة تقدير">
      <div className="award-frame">
        <img className="print-emblem" src="/palestine-emblem.svg" alt="شعار دولة فلسطين" />
        <p className="print-country">دولة فلسطين</p>
        <p className="print-ministry">وزارة التربية والتعليم</p>
        <p className="print-directorate">مديرية التربية والتعليم / {profile.directorate}</p>
        <div className="print-cover-rule" />
        <h1 className="award-title">شهادة تقدير</h1>

        <p className="award-intro">نُشيد هذا الطالب تقديرًا وتقديرًا لهذا الإنجاز:</p>

        <div className="award-student-block">
          <span className="award-label">اسم الطالب</span>
          <strong className="award-student-name">{certificate.studentName}</strong>
        </div>

        <table className="award-details" aria-label="بيانات شهادة التقدير">
          <tbody>
            <tr>
              <th>الصف</th>
              <td>{certificate.className}</td>
            </tr>
            <tr>
              <th>اسم مربي الصف</th>
              <td>{certificate.teacherName}</td>
            </tr>
            <tr>
              <th>اسم مدير المدرسة</th>
              <td>{certificate.managerName}</td>
            </tr>
            {certificate.reason ? (
              <tr>
                <th>السبب</th>
                <td>{certificate.reason}</td>
              </tr>
            ) : null}
          </tbody>
        </table>

        <div className="award-signatures">
          <div className="award-signature">
            <strong>{certificate.teacherName}</strong>
            <span>مربي الصف</span>
          </div>
          <div className="award-signature">
            <strong>{certificate.managerName}</strong>
            <span>مدير المدرسة</span>
          </div>
        </div>

        <div className="award-branding">
          {schoolLogo ? <img className="award-school-logo" src={schoolLogo} alt="شعار المدرسة" /> : <div className="award-school-logo award-school-logo-empty" aria-hidden="true" />}
          <span className="award-academic-year">العام الدراسي: {profile.academicYear}</span>
        </div>
      </div>
    </article>
  );
}
