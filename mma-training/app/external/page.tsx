import Link from "next/link";
import { EXTERNAL_REQS, LICENSE_RENEWALS, externalForRole } from "@/content/catalog";
import { requirePageGate } from "@/server/access";
import { Shell } from "@/components/shell";
import { StaffLock } from "@/components/staff-lock";

export const metadata = { title: "External credentials" };

export default async function ExternalPage() {
  const gate = await requirePageGate();
  if (gate.locked) return <StaffLock configured={gate.configured} />;
  const { ctx, staff } = gate;
  const mine = staff ? externalForRole(staff.role) : [];
  const mineIds = new Set(mine.map((item) => item.id));
  return (
    <Shell viewer={ctx.viewer} staff={staff} current="external">
      <p className="kicker">Outside this portal</p>
      <h1>External certification required</h1>
      <p className="callout">
        These courses must come from NYSED-, DOH-, or certifying-body-approved providers. This portal does not replace them. Obtain a certificate or attestation from the official provider and keep a copy in the employee file.
      </p>
      {!staff ? <p><Link href="/">Sign in</Link> to see which items apply to your role.</p> : null}
      {staff && (staff.role === "md" || staff.role === "pa") ? (
        <div className="note">
          <h2>License and registration renewals</h2>
          <ul>{LICENSE_RENEWALS.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
      ) : null}
      {staff && staff.role === "pa" ? (
        <p className="note">Physician assistants are mandated reporters, but they are not on NYSED’s child-abuse coursework list. Confirm that point before treating the two-hour course as required for a PA. The updated mandated-reporter curriculum does apply to PAs.</p>
      ) : null}
      <div className="grid">
        {EXTERNAL_REQS.map((item) => {
          const applies = mineIds.has(item.id);
          return (
            <article className="panel" key={item.id}>
              <span className={applies ? "badge req" : "badge opt"}>{applies ? "Applies to your role" : "Not routine for your role"}</span>
              <h2>{item.title}</h2>
              <p>{item.law}</p>
              <p>{item.who}</p>
              <p>{item.frequency}</p>
              <p>{item.note}</p>
              <p><a href={item.href} target="_blank" rel="noreferrer">Official information</a></p>
            </article>
          );
        })}
      </div>
    </Shell>
  );
}
