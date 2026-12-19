import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { sql } from "@/lib/db";

const STAFF_COOKIE = "mma_staff";
const MANAGER_COOKIE = "mma_mgr";
const GATE_COOKIE = "mma_gate";

export { STAFF_COOKIE, MANAGER_COOKIE, GATE_COOKIE };

async function signingKey(): Promise<string> {
  const rows = await sql<{ value: string }>("select value from app_kv where name = $1", ["session_key"]);
  if (rows[0]?.value) return rows[0].value;
  const value = randomBytes(32).toString("hex");
  await sql("insert into app_kv (name, value) values ($1, $2) on conflict (name) do nothing", ["session_key", value]);
  const again = await sql<{ value: string }>("select value from app_kv where name = $1", ["session_key"]);
  if (!again[0]?.value) throw new Error("Could not store the session key.");
  return again[0].value;
}

function sign(payload: string, key: string): string {
  const mac = createHmac("sha256", key).update(payload).digest("base64url");
  return `${payload}.${mac}`;
}

function unsign(token: string, key: string): string | null {
  const i = token.lastIndexOf(".");
  if (i <= 0) return null;
  const payload = token.slice(0, i);
  const mac = token.slice(i + 1);
  const expected = createHmac("sha256", key).update(payload).digest("base64url");
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return payload;
}

export async function sealGate(maxAgeSec: number): Promise<string> {
  const exp = Date.now() + maxAgeSec * 1000;
  const payload = Buffer.from(JSON.stringify({ gate: true, exp }), "utf8").toString("base64url");
  return sign(payload, await signingKey());
}

export async function openGate(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const payload = unsign(token, await signingKey());
  if (!payload) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { gate?: boolean; exp?: number };
    return data.gate === true && typeof data.exp === "number" && data.exp >= Date.now();
  } catch {
    return false;
  }
}

export async function sealStaff(staffId: string, version: number, maxAgeSec: number): Promise<string> {
  const exp = Date.now() + maxAgeSec * 1000;
  const payload = Buffer.from(JSON.stringify({ sid: staffId, v: version, exp }), "utf8").toString("base64url");
  return sign(payload, await signingKey());
}

export async function openStaff(token: string | undefined | null): Promise<{ sid: string; version: number } | null> {
  if (!token) return null;
  const payload = unsign(token, await signingKey());
  if (!payload) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { sid?: string; v?: number; exp?: number };
    if (!data.sid || typeof data.v !== "number" || typeof data.exp !== "number" || data.exp < Date.now()) return null;
    return { sid: data.sid, version: data.v };
  } catch {
    return null;
  }
}

export async function sealManager(stage: string, managerId: string, maxAgeSec: number): Promise<string> {
  const exp = Date.now() + maxAgeSec * 1000;
  const payload = Buffer.from(JSON.stringify({ mgr: true, stage, mid: managerId, exp }), "utf8").toString("base64url");
  return sign(payload, await signingKey());
}

export async function openManager(token: string | undefined | null): Promise<{ stage: string; managerId: string } | null> {
  if (!token) return null;
  const payload = unsign(token, await signingKey());
  if (!payload) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      mgr?: boolean;
      stage?: string;
      mid?: string;
      exp?: number;
    };
    if (data.mgr !== true || !data.stage || !data.mid || typeof data.exp !== "number" || data.exp < Date.now()) return null;
    return { stage: data.stage, managerId: data.mid };
  } catch {
    return null;
  }
}

export function cookieHeader(name: string, value: string, maxAge: number, secure: boolean, sameSite: "Lax" | "Strict"): string {
  const parts = [`${name}=${value}`, "Path=/", "HttpOnly", `SameSite=${sameSite}`, `Max-Age=${maxAge}`];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function clearCookie(name: string, secure: boolean, sameSite: "Lax" | "Strict" = "Lax"): string {
  const parts = [`${name}=`, "Path=/", "HttpOnly", `SameSite=${sameSite}`, "Max-Age=0"];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}
