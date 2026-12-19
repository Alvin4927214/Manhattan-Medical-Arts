import { NextResponse } from "next/server";
import { assertWrite, isSecure, jsonError, rateLimit, readJson, readViewer } from "@/server/http";
import { codeMatches, managerMode } from "@/server/manager-auth";
import { MANAGER_COOKIE, clearCookie, cookieHeader, sealManager } from "@/server/session";

export const runtime = "nodejs";

function clientKey(request: Request): string {
  return (request.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim().slice(0, 80);
}

export async function POST(request: Request) {
  const blocked = assertWrite(request);
  if (blocked) return blocked;
  const viewer = await readViewer(request);
  if (!viewer.ok) return jsonError("Sign in required.", 401);
  if (!rateLimit(`mgr:${clientKey(request)}`, 8, 15 * 60 * 1000)) {
    return jsonError("Too many tries. Wait 15 minutes.", 429);
  }
  const mode = managerMode();
  if (mode.mode === "published-missing") {
    return jsonError("The manager access code is not available to the server yet.", 503);
  }
  if (mode.mode === "code") {
    let body: unknown;
    try {
      body = await readJson(request, 4_000);
    } catch {
      return jsonError("The form could not be read.", 400);
    }
    const code = typeof (body as { code?: unknown }).code === "string" ? (body as { code: string }).code : "";
    if (!codeMatches(code, mode.secret)) return jsonError("That access code is not valid.", 401);
  }
  const token = await sealManager(viewer.viewer.stage, viewer.viewer.sub, 60 * 60 * 12);
  const response = NextResponse.json(
    { ok: true, localPreview: mode.mode === "local-preview" },
    { headers: { "cache-control": "private, no-store" } },
  );
  response.headers.append("set-cookie", cookieHeader(MANAGER_COOKIE, token, 60 * 60 * 12, isSecure(request), "Strict"));
  return response;
}

export async function DELETE(request: Request) {
  const blocked = assertWrite(request);
  if (blocked) return blocked;
  const response = NextResponse.json({ ok: true }, { headers: { "cache-control": "private, no-store" } });
  response.headers.append("set-cookie", clearCookie(MANAGER_COOKIE, isSecure(request), "Strict"));
  return response;
}
