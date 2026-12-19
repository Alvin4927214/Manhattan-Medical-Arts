import "server-only";
import { cookies } from "next/headers";
import { MANAGER_COOKIE, STAFF_COOKIE, openManager, openStaff } from "@/server/session";
import { managerMode } from "@/server/manager-auth";
import { getStaff, normalizeEmail, type Staff } from "@/server/repo";
import { readViewer, type Viewer } from "@/server/http";

export async function pageViewer(): Promise<{ ok: true; viewer: Viewer } | { ok: false; reason: string }> {
  return readViewer();
}

function cookieValue(header: string, name: string): string | null {
  const pair = header.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  return pair ? decodeURIComponent(pair.slice(name.length + 1)) : null;
}

async function staffForViewer(token: string | null, viewer: Viewer): Promise<Staff | null> {
  if (!viewer.email) return null;
  const opened = await openStaff(token);
  if (!opened || opened.sub !== viewer.sub) return null;
  const staff = await getStaff(opened.sid);
  if (!staff || staff.stage !== viewer.stage) return null;
  if (normalizeEmail(staff.email) !== normalizeEmail(viewer.email)) return null;
  if (staff.viewerSub && staff.viewerSub !== viewer.sub) return null;
  return staff;
}

export async function pageStaff(viewer: Viewer): Promise<Staff | null> {
  const jar = await cookies();
  return staffForViewer(jar.get(STAFF_COOKIE)?.value ?? null, viewer);
}

export async function pageManager(viewer: Viewer): Promise<"open" | "closed" | "unconfigured"> {
  if (managerMode().mode === "published-missing") return "unconfigured";
  const jar = await cookies();
  const session = await openManager(jar.get(MANAGER_COOKIE)?.value);
  if (!session || session.stage !== viewer.stage || session.sub !== viewer.sub) return "closed";
  return "open";
}

export async function requestStaff(request: Request, viewer: Viewer): Promise<Staff | null> {
  return staffForViewer(cookieValue(request.headers.get("cookie") ?? "", STAFF_COOKIE), viewer);
}

export async function requestManager(request: Request, viewer: Viewer): Promise<boolean> {
  if (managerMode().mode === "published-missing") return false;
  const session = await openManager(cookieValue(request.headers.get("cookie") ?? "", MANAGER_COOKIE));
  return Boolean(session && session.stage === viewer.stage && session.sub === viewer.sub);
}
