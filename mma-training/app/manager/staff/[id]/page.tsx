import Link from "next/link";
import { notFound } from "next/navigation";
import { EXTERNAL_REQS, MODULES, moduleRequirement } from "@/content/catalog";
import { officeLabel, roleLabel, type RoleId } from "@/content/practice";
import { pageManager, requirePageGate } from "@/server/access";
import { staffInvite, writeAudit } from "@/server/accounts";
import { externalRecords, getStaff, hepBFor, progressFor } from "@/server/repo";
import { Shell } from "@/components/shell";
import { StaffLock } from "@/components/staff-lock";
import { ExternalEditor, InviteCode, ResetDelete } from "@/components/manager-widgets";

const HEP_LABEL: Record<string, string> = {
  accept: "Accepted the vaccination series",
  already: "Already vaccinated or immune",
  contraindicated: "Medically contraindicated",
  decline: "Declined, OSHA Appendix A statement adopted",
};

export default async function EmployeePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entry = await requirePageGate();
  if (entry.locked) return <StaffLock configured={entry.configured} />;
  const { ctx, staff: actor } = entry;
  const gate = await pageManager(ctx);
  if (gate.kind !== "open") {
    return (
      <Shell viewer={ctx.viewer} staff={actor} current="manager">
        <p><Link href="/manager">Sign in as a manager</Link> to open an employee record.</p>
      </Shell>
    );
  }
  const employee = await getStaff(id);
  if (!employee || employee.stage !== ctx.stage) notFound();
  const invite = await staffInvite(employee.id);
  await writeAudit({ stage: ctx.stage, manager: gate.manager, action: "view_employee", target: employee.email, detail: "Opened the individual record, including the hepatitis B election if one is on file" });
  const progress = await progressFor(employee.id);
  const hep = await hepBFor(employee.id);
  const records = await externalRecords(employee.id);
  const byReq = new Map(records.map((record) => [record.requirementId, record]));
  return (
    <Shell viewer={ctx.viewer} staff={actor} current="manager">
      <p className="kicker"><Link href="/manager">All employees</Link></p>
      <h1>{employee.fullName}</h1>
      <p>{employee.email} · {officeLabel(employee.office)} · {roleLabel(employee.role)}</p>
      <h2>Modules</h2>
      <div className="matrix-wrap">
        <table>
          <thead>
            <tr><th>Module</th><th>For this role</th><th>Best</th><th>Attestation (Eastern Time)</th><th>Certificate</th></tr>
          </thead>
          <tbody>
            {progress.map((row) => {
              const mod = MODULES.find((item) => item.id === row.moduleId);
              const requirement = moduleRequirement(employee.role as RoleId, row.moduleId);
              return (
                <tr key={row.moduleId}>
                  <td>{mod?.title}</td>
                  <td>{requirement === "required" ? "Required" : "Optional"}</td>
                  <td>{row.best == null ? "—" : `${row.best.toFixed(1)}%`}</td>
                  <td>{row.attested ? `${row.signedName} · ${row.signedAtEt}` : "Not signed"}</td>
                  <td>{row.attested ? <a href={`/api/certificate/${row.moduleId}?staffId=${employee.id}`}>PDF</a> : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <section className="card">
        <InviteCode staffId={employee.id} outstanding={invite?.pending ?? false} redeemed={invite?.redeemed ?? false} />
      </section>
      <section className="confidential card">
        <h2>Confidential medical record</h2>
        <p>Hepatitis B vaccine election. Kept out of the general compliance CSV. Shown only on this individual record.</p>
        {hep ? (
          <ul>
            <li>{HEP_LABEL[hep.election] ?? hep.election}</li>
            {hep.alreadyDates ? <li>Note: {hep.alreadyDates}</li> : null}
            <li>Signed by {hep.signedName}</li>
            <li>{hep.signedAtEt}</li>
          </ul>
        ) : <p>No hepatitis B election on file.</p>}
      </section>
      <section className="card">
        <h2>External credentials on file</h2>
        <ul>
          {EXTERNAL_REQS.map((item) => {
            const record = byReq.get(item.id);
            const applies = item.roles.includes(employee.role);
            return (
              <li key={item.id}>
                {item.title} · {applies ? "Applies" : "Not routine"} · {record?.onFile ? "On file" : "Not marked"}
                {record?.completedOn ? ` · completed ${record.completedOn}` : ""}
                {record?.expiresOn ? ` · expires ${record.expiresOn}` : ""}
                {record?.verifiedBy ? ` · ${record.verifiedBy}` : ""}
              </li>
            );
          })}
        </ul>
        <ExternalEditor
          staffId={employee.id}
          items={EXTERNAL_REQS.map((item) => {
            const record = byReq.get(item.id);
            return {
              id: item.id,
              title: item.title,
              onFile: record?.onFile ?? false,
              completedOn: record?.completedOn ?? "",
              expiresOn: record?.expiresOn ?? "",
              verifiedBy: record?.verifiedBy ?? "",
            };
          })}
        />
      </section>
      <section className="card">
        <ResetDelete id={employee.id} email={employee.email} name={employee.fullName} />
      </section>
    </Shell>
  );
}
