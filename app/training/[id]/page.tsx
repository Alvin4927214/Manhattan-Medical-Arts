import Link from "next/link";
import { notFound } from "next/navigation";
import { LESSONS, type Block } from "@/content/lessons";
import { moduleById, moduleRequirement } from "@/content/catalog";
import { requirePageGate } from "@/server/access";
import { progressFor, reflectionsFor } from "@/server/repo";
import { Shell } from "@/components/shell";
import { StaffLock } from "@/components/staff-lock";
import { Reflections } from "@/components/reflections";

export default async function ModulePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const moduleId = Number(id);
  const mod = moduleById(moduleId);
  const blocks = LESSONS[moduleId];
  if (!mod || !blocks) notFound();
  const gate = await requirePageGate();
  if (gate.locked) return <StaffLock configured={gate.configured} />;
  const { ctx, staff } = gate;
  if (!staff) {
    return (
      <Shell viewer={ctx.viewer} staff={null}>
        <p><Link href="/">Sign in</Link> to read this module.</p>
      </Shell>
    );
  }
  const progress = (await progressFor(staff.id)).find((item) => item.moduleId === moduleId);
  const notes = await reflectionsFor(staff.id, moduleId);
  const prompts = blocks.filter((block): block is Extract<Block, { t: "prompt" }> => block.t === "prompt");
  const requirement = moduleRequirement(staff.role, moduleId);
  return (
    <Shell viewer={ctx.viewer} staff={staff} current="training">
      <p className="kicker">Module {mod.id} · {requirement === "required" ? "Required for your role" : "Optional for your role"}</p>
      <h1>{mod.title}</h1>
      <p>{mod.audience} {mod.frequency}. About {mod.minutes}.</p>
      {moduleId === 3 ? (
        <p className="callout">OSHA still requires a live question-and-answer session with Dr. Syra Hanif, MD, or another qualified trainer. This module does not replace that session.</p>
      ) : null}
      {moduleId === 8 ? (
        <p className="callout">Licensed physicians and PAs still need NYSED-approved infection control coursework every four years. This module does not satisfy that requirement.</p>
      ) : null}
      <div className="actions">
        <Link className="btn" href={`/training/${moduleId}/quiz`}>Take the quiz</Link>
        {progress?.passed ? <Link className="btn-line" href={`/training/${moduleId}/attest`}>Attestation</Link> : null}
        {progress?.attested ? <Link className="btn-line" href={`/training/${moduleId}/certificate`}>Certificate</Link> : null}
      </div>
      {progress?.best != null ? <p>Best score so far: {progress.best.toFixed(1)}% from {progress.attempts} attempt{progress.attempts === 1 ? "" : "s"}.</p> : null}
      <article className="reading">
        {blocks.map((block, index) => {
          if (block.t === "h") return <h2 key={index}>{block.text}</h2>;
          if (block.t === "p") return <p key={index}>{block.text}</p>;
          if (block.t === "note") return <p className="note" key={index}>{block.text}</p>;
          if (block.t === "ul") return <ul key={index}>{block.items.map((item) => <li key={item}>{item}</li>)}</ul>;
          if (block.t === "table") {
            return (
              <div className="table-wrap" key={index}>
                <table>
                  <thead><tr>{block.headers.map((header) => <th key={header}>{header}</th>)}</tr></thead>
                  <tbody>
                    {block.rows.map((row) => (
                      <tr key={row.join("|")}>{row.map((cell) => <td key={cell}>{cell}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          }
          return null;
        })}
      </article>
      <Reflections moduleId={moduleId} prompts={prompts.map((prompt) => ({ id: prompt.id, label: prompt.label }))} initial={notes} />
    </Shell>
  );
}
