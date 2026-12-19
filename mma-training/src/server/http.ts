import "server-only";
import { headers } from "next/headers";
import { getIdentity } from "../../cursor/identity.js";
import { sql } from "@/lib/db";

export const NO_STORE = { "cache-control": "private, no-store" };

export type Viewer = {
  stage: string;
  name: string;
  email: string;
  sub: string;
  kind: string;
  simulated: boolean;
};

export async function readViewer(request?: Request): Promise<{ ok: true; viewer: Viewer } | { ok: false; reason: string }> {
  const source = request ?? (await headers());
  const identity = (await getIdentity(source)) as {
    verified: boolean;
    reason?: string;
    stage?: string;
    name?: string;
    email?: string;
    sub?: string;
    kind?: string;
    simulated?: boolean;
  };
  if (!identity.verified || !identity.sub) {
    return { ok: false, reason: identity.reason ?? "missing_header" };
  }
  return {
    ok: true,
    viewer: {
      stage: identity.stage === "preview" ? "preview" : "production",
      name: identity.name ?? "",
      email: identity.email ?? "",
      sub: identity.sub,
      kind: identity.kind ?? "person",
      simulated: identity.simulated === true,
    },
  };
}

export function jsonError(error: string, status: number): Response {
  return Response.json({ error }, { status, headers: NO_STORE });
}

export function assertWrite(request: Request): Response | null {
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return null;
  if (site == null) {
    const origin = request.headers.get("origin");
    if (origin == null || origin === "null") {
      return Response.json({ error: "Forbidden." }, { status: 403, headers: NO_STORE });
    }
    return null;
  }
  return Response.json({ error: "Forbidden." }, { status: 403, headers: NO_STORE });
}

export function isSecure(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return new URL(request.url).protocol === "https:";
}

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

export async function rateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  const windowStart = new Date(Date.now() - windowMs).toISOString();
  await sql("delete from rate_limits where bucket = $1 and at < $2", [key.slice(0, 160), windowStart]);
  const rows = await sql<{ n: string | number }>(
    "select count(*) as n from rate_limits where bucket = $1 and at >= $2",
    [key.slice(0, 160), windowStart],
  );
  if (Number(rows[0]?.n ?? 0) >= limit) return false;
  await sql("insert into rate_limits (bucket) values ($1)", [key.slice(0, 160)]);
  return true;
}

export async function readJson(request: Request, maxBytes = 200_000): Promise<unknown> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > maxBytes) {
    throw new Error("too_large");
  }
  const text = await request.text();
  if (text.length > maxBytes) throw new Error("too_large");
  if (!text) return {};
  return JSON.parse(text) as unknown;
}
