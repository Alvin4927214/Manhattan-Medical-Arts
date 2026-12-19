import Link from "next/link";
import { PRACTICE } from "@/content/practice";
import { requirePageGate } from "@/server/access";
import { Shell } from "@/components/shell";
import { SignInForm } from "@/components/sign-in-form";
import { StaffLock } from "@/components/staff-lock";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const code = (await searchParams).code ?? "";
  const gate = await requirePageGate();
  if (gate.locked) return <StaffLock configured={gate.configured} />;
  const { ctx, staff } = gate;
  return (
    <Shell viewer={ctx.viewer} staff={staff}>
      <section className="hero">
        <div>
          <p className="kicker">Staff compliance training · 2026</p>
          <h1>Learn it once. Keep the record.</h1>
          <p className="lede">
            Read each module, take the quiz, and sign your first and last name. Progress stays with your work email so you can stop and come back on your phone or a desk computer.
          </p>
          <ul className="offices">
            {PRACTICE.offices.map((office) => (
              <li key={office.id}><strong>{office.label}.</strong> {office.address}</li>
            ))}
          </ul>
          <p>{PRACTICE.managerTitle}: {PRACTICE.manager}</p>
        </div>
        <div className="card">
          <h2>{staff ? "You are signed in" : "Start or resume"}</h2>
          <p>Use your first name, last name, and work email. Your manager’s invite code starts your record, and your personal passphrase is the only way back in.</p>
          {staff ? (
            <div className="actions">
              <Link className="btn" href="/training">Continue training</Link>
            </div>
          ) : null}
          <SignInForm
            inviteCode={code}
            initial={staff ? { firstName: staff.firstName, lastName: staff.lastName, email: staff.email, office: staff.office, role: staff.role } : undefined}
          />
        </div>
      </section>
    </Shell>
  );
}
