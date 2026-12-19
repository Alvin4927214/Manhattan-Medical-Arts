import Link from "next/link";
import { MODULES, externalForRole, moduleRequirement } from "@/content/catalog";
import { requirePageGate } from "@/server/access";
import { progressFor } from "@/server/repo";
import { Shell } from "@/components/shell";
import { StaffLock } from "@/components/staff-lock";
import { SignOutButton } from "@/components/sign-in-form";

export const metadata = { title: "Modules" };

export default async function TrainingPage() {
  const gate = await requirePageGate();
  if (gate.locked) return <StaffLock configured={gate.configured} />;
  const { ctx, staff } = gate;
  if (!staff) {
    return (
      <Shell viewer={ctx.viewer} staff={null} current="training">
        <div className="card">
          <h1>Sign in to see your modules</h1>
          <p><Link href="/">Enter your name and work email</Link> to start or resume.</p>
        </div>
      </Shell>
    );
  }
  const progress = await progressFor(staff.id);
  const byId = new Map(progress.map((item) => [item.moduleId, item]));
  const required = MODULES.filter((mod) => moduleRequirement(staff.role, mod.id) === "required");
  const done = required.filter((mod) => byId.get(mod.id)?.attested).length;
  const external = externalForRole(staff.role);
  return (
    <Shell viewer={ctx.viewer} staff={staff} current="training">
      <p className="kicker">Your training</p>
      <h1>{done} of {required.length} required modules signed</h1>
      <p>Optional modules stay on the list. They do not block a fully compliant record. Passing score is 80%, and retakes keep your best score.</p>
      <div className="actions no-print">
        <SignOutButton />
        {external.length > 0 ? <Link className="btn-line" href="/external">External credentials for your role</Link> : null}
      </div>
      <div className="grid modules" style={{ marginTop: 18 }}>
        {MODULES.map((mod) => {
          const row = byId.get(mod.id);
          const requirement = moduleRequirement(staff.role, mod.id);
          return (
            <Link className="module" key={mod.id} href={`/training/${mod.id}`}>
              <span className="num">Module {mod.id} · {mod.minutes}</span>
              <strong>{mod.title}</strong>
              <span>{mod.short}</span>
              <span className="badges">
                <span className={requirement === "required" ? "badge req" : "badge opt"}>{requirement === "required" ? "Required" : "Optional"}</span>
                {row?.attested ? <span className="badge done">Signed · {row.attestedScore?.toFixed(1)}%</span> : null}
                {!row?.attested && row?.best != null ? <span className="badge warn">Best {row.best.toFixed(1)}%</span> : null}
              </span>
            </Link>
          );
        })}
      </div>
    </Shell>
  );
}
