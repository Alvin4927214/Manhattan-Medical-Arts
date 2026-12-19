import Link from "next/link";
import { notFound } from "next/navigation";
import { moduleById } from "@/content/catalog";
import { PRACTICE, officeLabel, roleLabel } from "@/content/practice";
import { requirePageGate } from "@/server/access";
import { progressFor } from "@/server/repo";
import { Shell } from "@/components/shell";
import { StaffLock } from "@/components/staff-lock";

export default async function CertificatePage({ params }: { params: Promise<{ id: string }> }) {
  const moduleId = Number((await params).id);
  const mod = moduleById(moduleId);
  if (!mod) notFound();
  const gate = await requirePageGate();
  if (gate.locked) return <StaffLock configured={gate.configured} />;
  const { ctx, staff } = gate;
  if (!staff) {
    return (
      <Shell viewer={ctx.viewer} staff={null}>
        <p><Link href="/">Sign in</Link> to view a certificate.</p>
      </Shell>
    );
  }
  const progress = (await progressFor(staff.id)).find((item) => item.moduleId === moduleId);
  if (!progress?.attested || progress.attestedScore == null) {
    return (
      <Shell viewer={ctx.viewer} staff={staff} current="training">
        <h1>Certificate not ready</h1>
        <p><Link href={`/training/${moduleId}/quiz`}>Pass the quiz</Link> and sign the attestation first.</p>
      </Shell>
    );
  }
  return (
    <Shell viewer={ctx.viewer} staff={staff} current="training">
      <div className="actions no-print">
        <a className="btn" href={`/api/certificate/${moduleId}`}>Download PDF</a>
        <Link className="btn-line" href="/training">All modules</Link>
      </div>
      <p className="no-print">Use your browser’s print command for a paper copy of this page, or download the PDF.</p>
      <article className="sheet">
        <div className="rule" />
        <p className="kicker">{PRACTICE.name}</p>
        <h1>Certificate of Completion</h1>
        <p>This certifies that</p>
        <h2>{staff.fullName}</h2>
        <p>{roleLabel(staff.role)} · {officeLabel(staff.office)}</p>
        <p>completed {mod.title}</p>
        <p>Best score {progress.attestedScore.toFixed(1)}% · Passing threshold 80%</p>
        <p>Electronically signed by {progress.signedName}</p>
        <p>{progress.signedAtEt}</p>
        <p className="fine">This is an in-house Manhattan Medical Arts training record. It is not a license or a certificate from NYSED, the New York State Department of Health, or another external provider.</p>
        {moduleId === 3 ? <p className="fine">A live OSHA question-and-answer session with a qualified trainer is still required. The hepatitis B election is not printed here.</p> : null}
        {moduleId === 8 ? <p className="fine">This module does not satisfy NYSED-approved infection control coursework under Public Health Law §239 and Education Law §6505-b.</p> : null}
        <p className="fine">{PRACTICE.managerTitle}: {PRACTICE.manager}</p>
      </article>
    </Shell>
  );
}
