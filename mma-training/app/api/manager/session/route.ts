import { NextResponse } from "next/server";
import { isSecure, jsonError, rateLimit, readJson } from "@/server/http";
import { openWrite } from "@/server/access";
import { codeMatches, managerSetupSecret } from "@/server/manager-auth";
import { countManagers, createManager, loginManager, writeAudit } from "@/server/accounts";
import { normalizeEmail, normalizeName } from "@/server/repo";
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
  if (!rateLimit(`mgr:${clientKey(request)}`, 8, 15 * 60 * 1000)) {
    return jsonError("Too many tries. Wait 15 minutes.", 429);
  }
  let body: unknown;
  try {
    body = await readJson(request, 8_000);
  } catch {
    return jsonError("The form could not be read.", 400);
  }
  const data = body as { email?: unknown; passphrase?: unknown; fullName?: unknown; code?: unknown; setup?: unknown };
  const email = typeof data.email === "string" ? normalizeEmail(data.email) : "";
  const passphrase = typeof data.passphrase === "string" ? data.passphrase : "";
  const fullName = typeof data.fullName === "string" ? normalizeName(data.fullName) : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError("Enter your email.", 400);
  if (passphrase.length < 8) return jsonError("Use a personal passphrase of at least 8 characters.", 400);
  const existing = await countManagers(access.ctx.stage);
  if (data.setup === true || existing === 0) {
    if (existing > 0) return jsonError("A manager account already exists. Sign in with that email and passphrase.", 403);
    const secret = managerSetupSecret();
    if (!secret) return jsonError("The manager setup code is not available to the server yet.", 503);
    const code = typeof data.code === "string" ? data.code : "";
    if (!codeMatches(code, secret)) return jsonError("That setup code is not valid.", 401);
    if (fullName.length < 2) return jsonError("Enter your full name.", 400);
    const manager = await createManager({ stage: access.ctx.stage, fullName, email, passphrase });
    await writeAudit({ stage: access.ctx.stage, manager, action: "create_manager_account", target: manager.email, detail: "First manager account created" });
    return sessionResponse(request, access.ctx.stage, manager.id);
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
