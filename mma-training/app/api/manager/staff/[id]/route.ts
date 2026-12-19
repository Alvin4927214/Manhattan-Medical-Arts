import { jsonError, readJson } from "@/server/http";
import { openWrite, requestManager } from "@/server/access";
import { writeAudit } from "@/server/accounts";
import { deleteStaff, getStaff, normalizeEmail, resetStaff } from "@/server/repo";

export const runtime = "nodejs";

async function gate(request: Request, id: string) {
  const access = await openWrite(request);
  if ("error" in access) return access;
  const manager = await requestManager(request, access.ctx);
  if (!manager) return { error: jsonError("Sign in as a manager first.", 401) };
  const staff = await getStaff(id);
  if (!staff || staff.stage !== access.ctx.stage) return { error: jsonError("Employee not found.", 404) };
  return { staff, stage: access.ctx.stage, manager };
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
  await writeAudit({ stage: access.stage, manager: access.manager, action: "delete_employee", target: access.staff.email });
  return Response.json({ ok: true }, { headers: { "cache-control": "private, no-store" } });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const access = await gate(request, id);
  if ("error" in access) return access.error;
  const cleared = await resetStaff(access.stage, access.staff.id);
  if (!cleared) return jsonError("Employee not found.", 404);
  await writeAudit({ stage: access.stage, manager: access.manager, action: "reset_training", target: access.staff.email });
  return Response.json({ ok: true }, { headers: { "cache-control": "private, no-store" } });
}
