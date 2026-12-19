import Link from "next/link";
import { MODULES } from "@/content/catalog";
import { PRACTICE, ROLES, officeLabel, roleLabel } from "@/content/practice";
import { pageManager, requirePageGate } from "@/server/access";
import { listManagers, recentAudit } from "@/server/accounts";
import { roster, summarize } from "@/server/repo";
import { Shell } from "@/components/shell";
import { StaffLock } from "@/components/staff-lock";
import { AddPerson, CsvImport, ManageManagers, ManagerLogout, ManagerSignIn } from "@/components/manager-widgets";
export const metadata = { title: "Manager dashboard" };

export default async function ManagerPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; office?: string; role?: string; status?: string }>;
}) {
  const entry = await requirePageGate();
  if (entry.locked) return <StaffLock configured={entry.configured} />;
  const { ctx, staff } = entry;
  const gate = await pageManager(ctx);
  if (gate.kind === "unconfigured") {
    return (
      <Shell viewer={ctx.viewer} staff={staff} current="manager">
        <div className="card">
          <h1>Manager dashboard</h1>
          <p>Manager sign-in is not available until MMA_TRAINING_MANAGER_ACCESS_CODE is configured for Alvin Singh (pm2@mmedicalarts.com).</p>
        </div>
      </Shell>
    );
  }
  if (gate.kind !== "open") {
    return (
      <Shell viewer={ctx.viewer} staff={staff} current="manager">
        <div className="card" style={{ maxWidth: 560 }}>
          <p className="kicker">Practice manager</p>
          <h1>Compliance dashboard</h1>
          <ManagerSignIn />
        </div>
      </Shell>
    );
  }
  const filters = await searchParams;
  const q = (filters.q ?? "").trim().toLowerCase();
  const office = filters.office ?? "";
  const role = filters.role ?? "";
  const status = filters.status ?? "";
  const people = await roster(ctx.stage);
  const summary = summarize(people);
  const audit = await recentAudit(ctx.stage);
  const managers = await listManagers(ctx.stage);
  const shown = people.filter((person) => {
    const haystack = `${person.staff.fullName} ${person.staff.email}`.toLowerCase();
    if (q && !haystack.includes(q)) return false;
    if (office && person.staff.office !== office) return false;
    if (role && person.staff.role !== role) return false;
    if (status === "compliant" && !person.compliant) return false;
    if (status === "incomplete" && person.compliant) return false;
    return true;
  });
  return (
    <Shell viewer={ctx.viewer} staff={staff} current="manager">
      <div className="actions">
        <div>
          <p className="kicker">{PRACTICE.manager}</p>
          <h1>Compliance dashboard</h1>
        </div>
        <ManagerLogout />
      </div>
      <p>Signed in as {gate.manager.fullName} ({gate.manager.email}).</p>
      <div className="stats">
        <div className="stat"><b>{summary.count}</b><span>Staff</span></div>
        <div className="stat"><b>{summary.compliant}</b><span>Fully compliant</span></div>
        <div className="stat"><b>{summary.incomplete}</b><span>Incomplete</span></div>
        <div className="stat"><b>{summary.averageBest == null ? "—" : `${summary.averageBest.toFixed(1)}%`}</b><span>Average best score</span></div>
      </div>
      <p>Fully compliant means every module required for that role is attested. Optional modules are visible and are not part of the average. The hepatitis B election is not in the export.</p>
      <div className="actions">
        <a className="btn" href="/api/manager/export">Download audit CSV</a>
      </div>
      <form className="filters" action="/manager">
        <label>Search name or email<input name="q" defaultValue={filters.q ?? ""} /></label>
        <label>
          Office
          <select name="office" defaultValue={office}>
            <option value="">All offices</option>
            {PRACTICE.offices.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label>
          Role
          <select name="role" defaultValue={role}>
            <option value="">All roles</option>
            {ROLES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label>
          Status
          <select name="status" defaultValue={status}>
            <option value="">All statuses</option>
            <option value="compliant">Fully compliant</option>
            <option value="incomplete">Incomplete</option>
          </select>
        </label>
        <button className="btn" type="submit">Filter</button>
      </form>
      <p>{shown.length} shown of {people.length}.</p>
      <div className="matrix-wrap">
        <table className="matrix">
          <thead>
            <tr>
              <th className="name-col">Employee</th>
              <th>Status</th>
              {MODULES.map((mod) => <th key={mod.id}>M{mod.id}</th>)}
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 ? (
              <tr><td className="name-col" colSpan={11}>No employees match. Add a test person below, then delete that record before rollout.</td></tr>
            ) : shown.map((person) => (
              <tr key={person.staff.id}>
                <td className="name-col">
                  <Link href={`/manager/staff/${person.staff.id}`}>{person.staff.fullName}</Link>
                  <div className="fine">{person.staff.email}</div>
                  <div className="fine">{officeLabel(person.staff.office)} · {roleLabel(person.staff.role)}</div>
                </td>
                <td>{person.compliant ? "Compliant" : `${person.requiredDone}/${person.requiredTotal}`}</td>
                {person.cells.map((cell, index) => (
                  <td key={MODULES[index].id} className={cell.attested ? "cell-ok" : cell.requirement === "required" && !cell.attested ? "cell-due" : ""}>
                    <div>{cell.requirement === "required" ? "Req" : "Opt"}</div>
                    <div>{cell.best == null ? (cell.requirement === "required" ? "Due" : "—") : `${cell.best.toFixed(0)}%`}</div>
                    <div>{cell.attested ? "Signed" : ""}</div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section className="card" style={{ marginTop: 18 }}>
        <h2>Audit log</h2>
        {audit.length === 0 ? <p>No manager actions yet.</p> : (
          <ul>
            {audit.map((event) => (
              <li key={`${event.createdAt}-${event.action}-${event.target}`}>
                {event.createdAt} · {event.managerEmail} · {event.action}{event.target ? ` · ${event.target}` : ""}{event.detail ? ` · ${event.detail}` : ""}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="card" style={{ marginTop: 18 }}>
        <ManageManagers managers={managers} />
      </section>
      <div className="grid modules" style={{ marginTop: 18 }}>
        <div className="card"><AddPerson /></div>
        <div className="card"><CsvImport /></div>
      </div>
    </Shell>
  );
}
