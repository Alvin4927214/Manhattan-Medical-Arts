import Link from "next/link";
import { PRACTICE } from "@/content/practice";
import { pageStaff, pageViewer } from "@/server/access";
import { Shell, SignedOut } from "@/components/shell";
import { SignInForm } from "@/components/sign-in-form";

export default async function HomePage() {
  const viewer = await pageViewer();
  if (!viewer.ok) return <SignedOut reason={viewer.reason} />;
  const staff = await pageStaff(viewer.viewer);
  return (
    <Shell viewer={viewer.viewer} staff={staff}>
      <section className="hero">
        <div>
          <p className="kicker">Staff compliance training · 2026</p>
          <h1>Learn it once. Keep the record.</h1>
          <p className="lede">
            Read each module, take the quiz, and sign your name. Progress stays with your work email so you can stop and come back on your phone or a desk computer.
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
          <p>No password. Your name, work email, office, and role are how the practice tracks this training.</p>
          {staff ? (
            <div className="actions">
              <Link className="btn" href="/training">Continue training</Link>
            </div>
          ) : null}
          {viewer.viewer.email ? (
            <SignInForm
              email={viewer.viewer.email}
              initial={staff ? { firstName: staff.firstName, lastName: staff.lastName, office: staff.office, role: staff.role } : undefined}
            />
          ) : (
            <p>This sign-in has no email, so a training profile cannot be opened.</p>
          )}
        </div>
      </section>
    </Shell>
  );
}
