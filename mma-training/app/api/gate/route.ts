import { NextResponse } from "next/server";
import { codeMatches } from "@/server/manager-auth";
import { staffAccessSecret } from "@/server/staff-gate";
import { assertWrite, isSecure, jsonError, rateLimit, readJson } from "@/server/http";
import { GATE_COOKIE, cookieHeader, sealGate } from "@/server/session";

export const runtime = "nodejs";

function clientKey(request: Request): string {
  return (request.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim().slice(0, 80);
}

export async function POST(request: Request) {
  const blocked = assertWrite(request);
  if (blocked) return blocked;
  const secret = staffAccessSecret();
  if (!secret) return jsonError("Staff access is not open yet.", 503);
  if (!(await rateLimit(`gate:${clientKey(request)}`, 8, 15 * 60 * 1000))) {
    return jsonError("Too many tries. Wait 15 minutes.", 429);
  }
  let body: unknown;
  try {
    body = await readJson(request, 4_000);
  } catch {
    return jsonError("The form could not be read.", 400);
  }
  const password = typeof (body as { password?: unknown }).password === "string" ? (body as { password: string }).password : "";
  if (!codeMatches(password, secret)) return jsonError("That password is not valid.", 401);
  const token = await sealGate(60 * 60 * 24 * 14);
  const response = NextResponse.json({ ok: true }, { headers: { "cache-control": "private, no-store" } });
  response.headers.append("set-cookie", cookieHeader(GATE_COOKIE, token, 60 * 60 * 24 * 14, isSecure(request), "Lax"));
  return response;
}
