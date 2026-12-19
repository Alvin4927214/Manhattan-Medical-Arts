import Link from "next/link";
import { notFound } from "next/navigation";
import { ATTEST_CHECKS } from "@/content/lessons";
import { moduleById } from "@/content/catalog";
import { requirePageGate } from "@/server/access";
import { progressFor } from "@/server/repo";
import { Shell } from "@/components/shell";
import { StaffLock } from "@/components/staff-lock";
import { AttestForm } from "@/components/attest-form";

export default async function AttestPage({ params }: { params: Promise<{ id: string }> }) {
  const moduleId = Number((await params).id);
  const mod = moduleById(moduleId);
  const checks = ATTEST_CHECKS[moduleId];
  if (!mod || !checks) notFound();
  const gate = await requirePageGate();
  if (gate.locked) return <StaffLock configured={gate.configured} />;
  const { ctx, staff } = gate;
  if (!staff) {
    return (
      <Shell viewer={ctx.viewer} staff={null}>
        <p><Link href="/">Sign in</Link> to attest.</p>
      </Shell>
    );
  }
  const progress = (await progressFor(staff.id)).find((item) => item.moduleId === moduleId);
  return (
    <Shell viewer={ctx.viewer} staff={staff} current="training">
      <p className="kicker">Module {moduleId}</p>
      <h1>Attestation</h1>
      {!progress?.passed ? (
        <p>Pass the quiz first. <Link href={`/training/${moduleId}/quiz`}>Go to the quiz</Link>.</p>
      ) : progress.attested ? (
        <div className="card">
          <p>Signed by {progress.signedName}.</p>
          <p>{progress.signedAtEt}</p>
          <p>Best score on the certificate: {progress.attestedScore?.toFixed(1)}%.</p>
          <div className="actions">
            <Link className="btn" href={`/training/${moduleId}/certificate`}>View certificate</Link>
            <a className="btn-line" href={`/api/certificate/${moduleId}`}>Download PDF</a>
            <Link href={`/training/${moduleId}/quiz`}>Retake to improve the best score</Link>
          </div>
        </div>
      ) : (
        <>
          <p>Best passing score: {progress.best?.toFixed(1)}%. Type your full name to sign. The time is stored in Eastern Time.</p>
          <AttestForm moduleId={moduleId} checks={checks} firstName={staff.firstName} lastName={staff.lastName} />
        </>
      )}
    </Shell>
  );
}
