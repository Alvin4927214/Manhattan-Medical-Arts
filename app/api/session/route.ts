import { NextResponse } from "next/server";
import { isOfficeId, isRoleId } from "@/content/practice";
import { assertWrite, isSecure, jsonError, readJson, readViewer } from "@/server/http";
import { getStaffByEmail, legalName, normalizeEmail, normalizeName, upsertStaff } from "@/server/repo";
import { STAFF_COOKIE, clearCookie, cookieHeader, sealStaff } from "@/server/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const blocked = assertWrite(request);
  if (blocked) return blocked;
  const viewer = await readViewer(request);
  if (!viewer.ok) return jsonError("Sign in required.", 401);
  if (!viewer.viewer.email) return jsonError("Your sign-in has no email, so a staff profile cannot be opened.", 403);
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return jsonError("The form could not be read.", 400);
  }
  const data = body as { firstName?: unknown; lastName?: unknown; email?: unknown; office?: unknown; role?: unknown };
  const firstName = typeof data.firstName === "string" ? normalizeName(data.firstName) : "";
  const lastName = typeof data.lastName === "string" ? normalizeName(data.lastName) : "";
  const fullName = legalName(firstName, lastName);
  const accountEmail = normalizeEmail(viewer.viewer.email);
  const submittedEmail = typeof data.email === "string" ? normalizeEmail(data.email) : "";
  const office = typeof data.office === "string" ? data.office : "";
  const role = typeof data.role === "string" ? data.role : "";
  if (!fullName) return jsonError("Enter both a first name and a last name.", 400);
  if (submittedEmail && submittedEmail !== accountEmail) {
    return jsonError("Use the email on your sign-in. Another work email cannot be opened from this account.", 403);
  }
  if (!isOfficeId(office)) return jsonError("Choose Manhattan or Forest Hills.", 400);
  if (!isRoleId(role)) return jsonError("Choose your role.", 400);
  const existing = await getStaffByEmail(viewer.viewer.stage, accountEmail);
  if (existing?.viewerSub && existing.viewerSub !== viewer.viewer.sub) {
    return jsonError("This work email is already tied to another sign-in.", 403);
  }
  const staff = await upsertStaff({
    stage: viewer.viewer.stage,
    firstName,
    lastName,
    email: accountEmail,
    office,
    role,
    viewerSub: viewer.viewer.sub,
  });
  const token = await sealStaff(staff.id, viewer.viewer.sub, 60 * 60 * 24 * 45);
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
