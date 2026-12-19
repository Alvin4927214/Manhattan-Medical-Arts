import "server-only";
import { cookies } from "next/headers";
import { MANAGER_COOKIE, STAFF_COOKIE, openManager, openStaff } from "@/server/session";
import { managerMode } from "@/server/manager-auth";
import { getStaff, type Staff } from "@/server/repo";
import { readViewer, type Viewer } from "@/server/http";

export async function pageViewer(): Promise<{ ok: true; viewer: Viewer } | { ok: false; reason: string }> {
  return readViewer();
}

export async function pageStaff(stage: string): Promise<Staff | null> {
  const jar = await cookies();
  const id = await openStaff(jar.get(STAFF_COOKIE)?.value);
  if (!id) return null;
  const staff = await getStaff(id);
  if (!staff || staff.stage !== stage) return null;
  return staff;
}

export async function pageManager(stage: string): Promise<"open" | "closed" | "unconfigured"> {
  if (managerMode().mode === "published-missing") return "unconfigured";
  const jar = await cookies();
  const session = await openManager(jar.get(MANAGER_COOKIE)?.value);
  if (!session || session.stage !== stage) return "closed";
  return "open";
}

export async function requestStaff(request: Request, stage: string): Promise<Staff | null> {
  const header = request.headers.get("cookie") ?? "";
  const pair = header.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${STAFF_COOKIE}=`));
  const token = pair ? decodeURIComponent(pair.slice(STAFF_COOKIE.length + 1)) : null;
  const id = await openStaff(token);
  if (!id) return null;
  const staff = await getStaff(id);
  if (!staff || staff.stage !== stage) return null;
  return staff;
}

export async function requestManager(request: Request, stage: string): Promise<boolean> {
  if (managerMode().mode === "published-missing") return false;
  const header = request.headers.get("cookie") ?? "";
  const pair = header.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${MANAGER_COOKIE}=`));
  const token = pair ? decodeURIComponent(pair.slice(MANAGER_COOKIE.length + 1)) : null;
  const session = await openManager(token);
  return Boolean(session && session.stage === stage);
}
