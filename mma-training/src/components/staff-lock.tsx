import { PRACTICE } from "@/content/practice";
import { StaffPasswordForm } from "@/components/staff-password-form";

export function StaffLock({ configured }: { configured: boolean }) {
  return (
    <div className="shell">
      <main id="content" className="card" style={{ maxWidth: 480, marginTop: "8vh" }}>
        <p className="kicker">{PRACTICE.name}</p>
        <h1>Staff access</h1>
        <p>Manhattan and Forest Hills staff use the shared access password, then their own name and work email.</p>
        {configured ? (
          <StaffPasswordForm />
        ) : (
          <p className="callout">Staff access is not open yet. The access password has not been configured.</p>
        )}
      </main>
    </div>
  );
}
