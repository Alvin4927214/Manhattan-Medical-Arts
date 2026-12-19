import Link from "next/link";
import { PRACTICE, officeLabel, roleLabel } from "@/content/practice";
import type { Staff } from "@/server/repo";
import type { Viewer } from "@/server/http";

export function Shell({
  viewer,
  staff,
  current,
  children,
}: {
  viewer: Viewer | null;
  staff: Staff | null;
  current?: "training" | "external" | "manager";
  children: React.ReactNode;
}) {
  return (
    <div className="shell">
      <header className="top">
        <Link href="/" className="brand">
          <span className="mark" aria-hidden>M</span>
          <span>
            <strong>{PRACTICE.name}</strong>
            <small>{PRACTICE.line}</small>
          </span>
        </Link>
        <nav className="nav" aria-label="Training">
          <Link href="/training" aria-current={current === "training" ? "page" : undefined}>Modules</Link>
          <Link href="/external" aria-current={current === "external" ? "page" : undefined}>External credentials</Link>
          <Link href="/manager" aria-current={current === "manager" ? "page" : undefined}>Manager</Link>
        </nav>
        {staff ? (
          <p className="who">{staff.fullName} · {officeLabel(staff.office)} · {roleLabel(staff.role)}</p>
        ) : null}
      </header>
      <main id="content">{children}</main>
      <footer className="footer">
        <p>{PRACTICE.name} · {PRACTICE.managerTitle} {PRACTICE.manager}</p>
        <p>Manhattan: {PRACTICE.offices[0].address}</p>
        <p>Forest Hills: {PRACTICE.offices[1].address}</p>
        <p>Reference training materials, December 2026. Not legal advice.</p>
      </footer>
    </div>
  );
}

