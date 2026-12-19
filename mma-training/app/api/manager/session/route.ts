import { NextResponse } from "next/server";
import { isSecure, jsonError, rateLimit, readJson } from "@/server/http";
import { openWrite } from "@/server/access";
import { loginManager, writeAudit } from "@/server/accounts";
import { normalizeEmail } from "@/server/repo";
import { MANAGER_COOKIE, clearCookie, cookieHeader, sealManager } from "@/server/session";

export const runtime = "nodejs";

function clientKey(request: Request): string {
  return (request.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim().slice(0, 80);
}

function sessionResponse(request: Request, stage: string, managerId: string) {
  return sealManager(stage, managerId, 60 * 60 * 12).then((token) => {
    const response = NextResponse.json({ ok: true }, { headers: { "cache-control": "private, no-store" } });
    response.headers.append("set-cookie", cookieHeader(MANAGER_COOKIE, token, 60 * 60 * 12, isSecure(request), "Strict"));
    return response;
  });
}

export async function POST(request: Request) {
  const access = await openWrite(request);
  if ("error" in access) return access.error;
  if (!(await rateLimit(`mgr:${clientKey(request)}`, 8, 15 * 60 * 1000))) {
    return jsonError("Too many tries. Wait 15 minutes.", 429);
  }
  let body: unknown;
  try {
    body = await readJson(request, 8_000);
  } catch {
    return jsonError("The form could not be read.", 400);
  }
  const data = body as { email?: unknown; passphrase?: unknown };
  const email = typeof data.email === "string" ? normalizeEmail(data.email) : "";
  const passphrase = typeof data.passphrase === "string" ? data.passphrase : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || passphrase.length < 8) {
    return jsonError("That email or passphrase is not valid.", 401);
  }
  const manager = await loginManager(access.ctx.stage, email, passphrase);
  if (!manager) return jsonError("That email or passphrase is not valid.", 401);
  await writeAudit({ stage: access.ctx.stage, manager, action: "manager_sign_in", target: manager.email });
  return sessionResponse(request, access.ctx.stage, manager.id);
}

export async function DELETE(request: Request) {
  const access = await openWrite(request);
  if ("error" in access) return access.error;
  const response = NextResponse.json({ ok: true }, { headers: { "cache-control": "private, no-store" } });
  response.headers.append("set-cookie", clearCookie(MANAGER_COOKIE, isSecure(request), "Strict"));
  return response;
}
