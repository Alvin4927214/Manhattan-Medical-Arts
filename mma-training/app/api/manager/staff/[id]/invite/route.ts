import { jsonError } from "@/server/http";
import { openWrite, requestManager } from "@/server/access";
import { reissueInvite, staffInvite, writeAudit } from "@/server/accounts";
import { getStaff } from "@/server/repo";

export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await openWrite(request);
  if ("error" in access) return access.error;
  const manager = await requestManager(request, access.ctx);
  if (!manager) return jsonError("Sign in as a manager first.", 401);
  const { id } = await context.params;
  const staff = await getStaff(id);
  if (!staff || staff.stage !== access.ctx.stage) return jsonError("Employee not found.", 404);
  const inviteCode = await reissueInvite(staff.id);
  if (!inviteCode) return jsonError("Employee not found.", 404);
  await writeAudit({
    stage: access.ctx.stage,
    manager,
    action: "reissue_invite",
    target: staff.email,
    detail: "Previous sign-in was cleared",
  });
  return Response.json({ inviteCode }, { headers: { "cache-control": "private, no-store" } });
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const access = await openWrite(request);
  if ("error" in access) return access.error;
  const manager = await requestManager(request, access.ctx);
  if (!manager) return jsonError("Sign in as a manager first.", 401);
  const { id } = await context.params;
  const staff = await getStaff(id);
  if (!staff || staff.stage !== access.ctx.stage) return jsonError("Employee not found.", 404);
  const invite = await staffInvite(staff.id);
  await writeAudit({ stage: access.ctx.stage, manager, action: "view_invite", target: staff.email });
  return Response.json({ inviteCode: invite?.code ?? "", redeemed: invite?.redeemed ?? false }, { headers: { "cache-control": "private, no-store" } });
}
