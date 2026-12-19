import "server-only";
import { cookies } from "next/headers";
import { GATE_COOKIE, MANAGER_COOKIE, STAFF_COOKIE, openGate, openManager, openStaff } from "@/server/session";
import { managerSetupSecret } from "@/server/manager-auth";
import { staffAccessSecret } from "@/server/staff-gate";
import { countManagers, getManager, staffPassphraseVersion, type ManagerAccount } from "@/server/accounts";
import { getStaff, type Staff } from "@/server/repo";
import { assertWrite, jsonError, readViewer, type Viewer } from "@/server/http";

export type PortalContext = {
  stage: string;
  viewer: Viewer | null;
};

function cookieValue(header: string, name: string): string | null {
  const pair = header.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  return pair ? decodeURIComponent(pair.slice(name.length + 1)) : null;
}

export async function portalContext(request?: Request): Promise<PortalContext> {
  const result = await readViewer(request);
  if (result.ok) return { stage: result.viewer.stage, viewer: result.viewer };
  return { stage: "production", viewer: null };
}

export async function requirePageGate(): Promise<
  | { locked: true; configured: boolean }
  | { locked: false; ctx: PortalContext; staff: Staff | null }
> {
  const configured = staffAccessSecret() !== null;
  if (!configured || !(await pageGateOpen())) return { locked: true, configured };
  const ctx = await portalContext();
  return { locked: false, ctx, staff: await pageStaff(ctx) };
}

export async function pageGateOpen(): Promise<boolean> {
  if (!staffAccessSecret()) return false;
  const jar = await cookies();
  return openGate(jar.get(GATE_COOKIE)?.value);
}

export async function assertGate(request: Request): Promise<Response | null> {
  if (!staffAccessSecret()) return jsonError("Staff access is not open yet.", 503);
  const open = await openGate(cookieValue(request.headers.get("cookie") ?? "", GATE_COOKIE));
  if (!open) return jsonError("Enter the staff access password.", 401);
  return null;
}

export async function openWrite(request: Request): Promise<{ error: Response } | { ctx: PortalContext }> {
  const blocked = assertWrite(request);
  if (blocked) return { error: blocked };
  const gate = await assertGate(request);
  if (gate) return { error: gate };
  return { ctx: await portalContext(request) };
}

export async function openRead(request: Request): Promise<{ error: Response } | { ctx: PortalContext }> {
  const gate = await assertGate(request);
  if (gate) return { error: gate };
  return { ctx: await portalContext(request) };
}

async function staffFromToken(token: string | null | undefined, stage: string): Promise<Staff | null> {
  const opened = await openStaff(token);
  if (!opened) return null;
  const staff = await getStaff(opened.sid);
  if (!staff || staff.stage !== stage) return null;
  if ((await staffPassphraseVersion(staff.id)) !== opened.version) return null;
  return staff;
}

export async function pageStaff(ctx: PortalContext): Promise<Staff | null> {
  const jar = await cookies();
  return staffFromToken(jar.get(STAFF_COOKIE)?.value, ctx.stage);
}

export async function requestStaff(request: Request, ctx: PortalContext): Promise<Staff | null> {
  return staffFromToken(cookieValue(request.headers.get("cookie") ?? "", STAFF_COOKIE), ctx.stage);
}

export type ManagerGate =
  | { kind: "unconfigured" }
  | { kind: "setup" }
  | { kind: "closed" }
  | { kind: "open"; manager: ManagerAccount };

export async function pageManager(ctx: PortalContext): Promise<ManagerGate> {
  const jar = await cookies();
  const session = await openManager(jar.get(MANAGER_COOKIE)?.value);
  if (session && session.stage === ctx.stage) {
    const manager = await getManager(session.managerId);
    if (manager && manager.stage === ctx.stage) return { kind: "open", manager };
  }
  const managers = await countManagers(ctx.stage);
  if (managers === 0 && !managerSetupSecret()) return { kind: "unconfigured" };
  if (managers === 0) return { kind: "setup" };
  return { kind: "closed" };
}

export async function requestManager(request: Request, ctx: PortalContext): Promise<ManagerAccount | null> {
  const session = await openManager(cookieValue(request.headers.get("cookie") ?? "", MANAGER_COOKIE));
  if (!session || session.stage !== ctx.stage) return null;
  const manager = await getManager(session.managerId);
  if (!manager || manager.stage !== ctx.stage) return null;
  return manager;
}
