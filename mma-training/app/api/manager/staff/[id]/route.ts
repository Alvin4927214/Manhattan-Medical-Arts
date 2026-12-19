import { jsonError, readJson } from "@/server/http";
import { openWrite, requestManager } from "@/server/access";
import { deleteStaff, getStaff, normalizeEmail, resetStaff } from "@/server/repo";

export const runtime = "nodejs";

async function gate(request: Request, id: string) {
  const access = await openWrite(request);
  if ("error" in access) return access;
  const manager = await requestManager(request, access.ctx);
  if (!manager) return { error: jsonError("Manager access code required.", 401) };
  const staff = await getStaff(id);
  if (!staff || staff.stage !== access.ctx.stage) return { error: jsonError("Employee not found.", 404) };
  return { staff, stage: access.ctx.stage };
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const access = await gate(request, id);
  if ("error" in access) return access.error;
  let body: unknown = {};
  try {
    body = await readJson(request, 8_000);
  } catch {
    return jsonError("Confirm the email before deleting.", 400);
  }
  const confirmEmail = normalizeEmail(typeof (body as { confirmEmail?: unknown }).confirmEmail === "string" ? (body as { confirmEmail: string }).confirmEmail : "");
  if (confirmEmail !== access.staff.email) return jsonError("Type the employee's work email to confirm deletion.", 400);
  const removed = await deleteStaff(access.stage, access.staff.id);
  if (!removed) return jsonError("Employee not found.", 404);
  return Response.json({ ok: true }, { headers: { "cache-control": "private, no-store" } });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const access = await gate(request, id);
  if ("error" in access) return access.error;
  const cleared = await resetStaff(access.stage, access.staff.id);
  if (!cleared) return jsonError("Employee not found.", 404);
  return Response.json({ ok: true }, { headers: { "cache-control": "private, no-store" } });
}
