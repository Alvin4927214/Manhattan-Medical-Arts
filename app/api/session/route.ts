import { NextResponse } from "next/server";
import { isOfficeId, isRoleId } from "@/content/practice";
import { assertWrite, isSecure, jsonError, readJson, readViewer } from "@/server/http";
import { normalizeEmail, normalizeName, upsertStaff } from "@/server/repo";
import { STAFF_COOKIE, clearCookie, cookieHeader, sealStaff } from "@/server/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const blocked = assertWrite(request);
  if (blocked) return blocked;
  const viewer = await readViewer(request);
  if (!viewer.ok) return jsonError("Sign in required.", 401);
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return jsonError("The form could not be read.", 400);
  }
  const data = body as { fullName?: unknown; email?: unknown; office?: unknown; role?: unknown };
  const fullName = typeof data.fullName === "string" ? normalizeName(data.fullName) : "";
  const email = typeof data.email === "string" ? normalizeEmail(data.email) : "";
  const office = typeof data.office === "string" ? data.office : "";
  const role = typeof data.role === "string" ? data.role : "";
  if (fullName.length < 2 || fullName.length > 120) return jsonError("Enter your full name.", 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) return jsonError("Enter a work email.", 400);
  if (!isOfficeId(office)) return jsonError("Choose Manhattan or Forest Hills.", 400);
  if (!isRoleId(role)) return jsonError("Choose your role.", 400);
  const staff = await upsertStaff({ stage: viewer.viewer.stage, fullName, email, office, role });
  const token = await sealStaff(staff.id, 60 * 60 * 24 * 45);
  const response = NextResponse.json(
    { id: staff.id, fullName: staff.fullName, email: staff.email, office: staff.office, role: staff.role },
    { headers: { "cache-control": "private, no-store" } },
  );
  response.headers.append("set-cookie", cookieHeader(STAFF_COOKIE, token, 60 * 60 * 24 * 45, isSecure(request), "Lax"));
  return response;
}

export async function DELETE(request: Request) {
  const blocked = assertWrite(request);
  if (blocked) return blocked;
  const response = NextResponse.json({ ok: true }, { headers: { "cache-control": "private, no-store" } });
  response.headers.append("set-cookie", clearCookie(STAFF_COOKIE, isSecure(request)));
  return response;
}
