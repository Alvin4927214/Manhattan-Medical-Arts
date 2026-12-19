import { EXTERNAL_REQS } from "@/content/catalog";
import { jsonError, readJson } from "@/server/http";
import { openWrite, requestManager } from "@/server/access";
import { writeAudit } from "@/server/accounts";
import { getStaff, saveExternal } from "@/server/repo";

export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await openWrite(request);
  if ("error" in access) return access.error;
  const manager = await requestManager(request, access.ctx);
  if (!manager) return jsonError("Sign in as a manager first.", 401);
  const { id } = await context.params;
  const staff = await getStaff(id);
  if (!staff || staff.stage !== access.ctx.stage) return jsonError("Employee not found.", 404);
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return jsonError("The form could not be read.", 400);
  }
  const data = body as { requirementId?: unknown; onFile?: unknown; completedOn?: unknown; expiresOn?: unknown; verifiedBy?: unknown };
  const requirementId = typeof data.requirementId === "string" ? data.requirementId : "";
  if (!EXTERNAL_REQS.some((item) => item.id === requirementId)) return jsonError("Unknown credential.", 400);
  const completedOn = typeof data.completedOn === "string" ? data.completedOn.trim().slice(0, 40) : "";
  const expiresOn = typeof data.expiresOn === "string" ? data.expiresOn.trim().slice(0, 40) : "";
  const verifiedBy = typeof data.verifiedBy === "string" ? data.verifiedBy.trim().slice(0, 120) : "";
  await saveExternal(staff.id, { requirementId, onFile: data.onFile === true, completedOn, expiresOn, verifiedBy });
  await writeAudit({ stage: access.ctx.stage, manager, action: "update_external_credential", target: staff.email, detail: requirementId });
  return Response.json({ ok: true }, { headers: { "cache-control": "private, no-store" } });
}
