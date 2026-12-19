import { ATTEST_CHECKS, FEEDBACK_ITEMS } from "@/content/lessons";
import { transaction } from "@/lib/db";
import { assertWrite, jsonError, rateLimit, readJson, readViewer } from "@/server/http";
import { requestStaff } from "@/server/access";
import { attestModule, legalName, passingBest } from "@/server/repo";
import { nowEt } from "@/server/time";

export const runtime = "nodejs";

const SCALES = new Set(["strongly_agree", "agree", "disagree", "strongly_disagree"]);
const ELECTIONS = new Set(["accept", "already", "contraindicated", "decline"]);

export async function POST(request: Request) {
  const blocked = assertWrite(request);
  if (blocked) return blocked;
  const viewer = await readViewer(request);
  if (!viewer.ok) return jsonError("Sign in required.", 401);
  const staff = await requestStaff(request, viewer.viewer);
  if (!staff) return jsonError("Choose your name and work email to continue.", 401);
  if (!rateLimit(`attest:${staff.id}`, 30, 60 * 60 * 1000)) return jsonError("Too many signatures. Wait a few minutes.", 429);
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return jsonError("The attestation could not be read.", 400);
  }
  const data = body as {
    moduleId?: unknown;
    signedFirst?: unknown;
    signedLast?: unknown;
    acks?: unknown;
    feedback?: unknown;
    hepB?: unknown;
  };
  const moduleId = Number(data.moduleId);
  const checks = ATTEST_CHECKS[moduleId];
  if (!checks) return jsonError("Unknown module.", 404);
  const best = await passingBest(staff.id, moduleId);
  if (best == null) return jsonError("Pass the quiz with 80% before you sign.", 400);
  if (!staff.firstName || !staff.lastName) return jsonError("Add both a first name and a last name on your profile before signing.", 400);
  const signedName = legalName(typeof data.signedFirst === "string" ? data.signedFirst : "", typeof data.signedLast === "string" ? data.signedLast : "");
  if (!signedName || signedName.toLowerCase() !== staff.fullName.toLowerCase()) {
    return jsonError(`Sign with your first and last name: ${staff.fullName}.`, 400);
  }
  const acks = Array.isArray(data.acks) ? data.acks.filter((item): item is string => typeof item === "string") : [];
  if (!checks.every((check) => acks.includes(check.id))) return jsonError("Confirm each statement before signing.", 400);

  let feedback: Record<string, string> | null = null;
  if (moduleId === 1) {
    const raw = data.feedback;
    if (!raw || typeof raw !== "object") return jsonError("Complete the training feedback form.", 400);
    const source = raw as Record<string, unknown>;
    feedback = {};
    for (const item of FEEDBACK_ITEMS) {
      const value = source[item.id];
      if (typeof value !== "string" || !SCALES.has(value)) return jsonError("Complete the training feedback form.", 400);
      feedback[item.id] = value;
    }
    for (const key of ["useful", "unclear", "future", "language"] as const) {
      const value = source[key];
      if (typeof value !== "string" || value.length > 2000) return jsonError("Shorten the feedback comments.", 400);
      feedback[key] = value.trim();
    }
  }

  let hepB: { election: string; alreadyDates: string; signedName: string } | null = null;
  if (moduleId === 3 && data.hepB && typeof data.hepB === "object") {
    const raw = data.hepB as { election?: unknown; alreadyDates?: unknown; ackDecline?: unknown; signedFirst?: unknown; signedLast?: unknown };
    const election = typeof raw.election === "string" ? raw.election : "";
    if (!ELECTIONS.has(election)) return jsonError("Choose a hepatitis B vaccine election.", 400);
    if (election === "decline" && raw.ackDecline !== true) {
      return jsonError("Read and adopt the OSHA declination statement before declining.", 400);
    }
    const alreadyDates = typeof raw.alreadyDates === "string" ? raw.alreadyDates.trim().slice(0, 200) : "";
    const hepName = legalName(typeof raw.signedFirst === "string" ? raw.signedFirst : "", typeof raw.signedLast === "string" ? raw.signedLast : "");
    if (!hepName || hepName.toLowerCase() !== staff.fullName.toLowerCase()) {
      return jsonError(`Sign the vaccine election with your first and last name: ${staff.fullName}.`, 400);
    }
    hepB = { election, alreadyDates, signedName: hepName };
  } else if (moduleId === 3) {
    return jsonError("Complete the confidential hepatitis B vaccine election.", 400);
  }

  const stamp = nowEt();
  await transaction((q) =>
    attestModule(q, {
      staffId: staff.id,
      moduleId,
      signedName,
      signedAtIso: stamp.iso,
      signedAtEt: stamp.et,
      bestScore: best,
      feedback,
      hepB,
    }),
  );
  return Response.json({ ok: true, signedAtEt: stamp.et, bestScore: best }, { headers: { "cache-control": "private, no-store" } });
}
