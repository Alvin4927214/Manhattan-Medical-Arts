import { EXTERNAL_REQS } from "@/content/catalog";
import { assertWrite, jsonError, readJson, readViewer } from "@/server/http";
import { requestManager } from "@/server/access";
import { getStaff, saveExternal } from "@/server/repo";

export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = assertWrite(request);
  if (blocked) return blocked;
  const viewer = await readViewer(request);
  if (!viewer.ok) return jsonError("Sign in required.", 401);
  const manager = await requestManager(request, viewer.viewer.stage);
  if (!manager) return jsonError("Manager access code required.", 401);
  const { id } = await context.params;
  const staff = await getStaff(id);
  if (!staff || staff.stage !== viewer.viewer.stage) return jsonError("Employee not found.", 404);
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
  return Response.json({ ok: true }, { headers: { "cache-control": "private, no-store" } });
}
