import { NextResponse } from "next/server";
import { isOfficeId, isRoleId } from "@/content/practice";
import { isSecure, jsonError, rateLimit, readJson } from "@/server/http";
import { legalName, normalizeEmail, normalizeName } from "@/server/repo";
import { openWrite } from "@/server/access";
import { redeemOrResume, staffPassphraseVersion } from "@/server/accounts";
import { STAFF_COOKIE, clearCookie, cookieHeader, sealStaff } from "@/server/session";

export const runtime = "nodejs";

function clientKey(request: Request): string {
  return (request.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim().slice(0, 80);
}

export async function POST(request: Request) {
  const access = await openWrite(request);
  if ("error" in access) return access.error;
  if (!(await rateLimit(`staff:${clientKey(request)}`, 8, 15 * 60 * 1000))) {
    return jsonError("Too many tries. Wait 15 minutes.", 429);
  }
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return jsonError("The form could not be read.", 400);
  }
  const data = body as {
    firstName?: unknown;
    lastName?: unknown;
    email?: unknown;
    office?: unknown;
    role?: unknown;
    passphrase?: unknown;
    inviteCode?: unknown;
  };
  const firstName = typeof data.firstName === "string" ? normalizeName(data.firstName) : "";
  const lastName = typeof data.lastName === "string" ? normalizeName(data.lastName) : "";
  if (!legalName(firstName, lastName)) return jsonError("Enter both a first name and a last name.", 400);
  const email = typeof data.email === "string" ? normalizeEmail(data.email) : "";
  const office = typeof data.office === "string" ? data.office : "";
  const role = typeof data.role === "string" ? data.role : "";
  const passphrase = typeof data.passphrase === "string" ? data.passphrase : "";
  const inviteCode = typeof data.inviteCode === "string" ? data.inviteCode : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) return jsonError("Enter a work email.", 400);
  if (!isOfficeId(office)) return jsonError("Choose Manhattan or Forest Hills.", 400);
  if (!isRoleId(role)) return jsonError("Choose your role.", 400);
  const claimed = await redeemOrResume({
    stage: access.ctx.stage,
    firstName,
    lastName,
    email,
    office,
    role,
    passphrase,
    inviteCode,
  });
  if (!claimed.ok) return jsonError("Those sign-in details were not accepted.", 401);
  const version = await staffPassphraseVersion(claimed.staff.id);
  const token = await sealStaff(claimed.staff.id, version, 60 * 60 * 24 * 45);
  const response = NextResponse.json(
    { id: claimed.staff.id, fullName: claimed.staff.fullName, email: claimed.staff.email, office: claimed.staff.office, role: claimed.staff.role },
    { headers: { "cache-control": "private, no-store" } },
  );
  response.headers.append("set-cookie", cookieHeader(STAFF_COOKIE, token, 60 * 60 * 24 * 45, isSecure(request), "Lax"));
  return response;
}

export async function DELETE(request: Request) {
  const access = await openWrite(request);
  if ("error" in access) return access.error;
  const response = NextResponse.json({ ok: true }, { headers: { "cache-control": "private, no-store" } });
  response.headers.append("set-cookie", clearCookie(STAFF_COOKIE, isSecure(request)));
  return response;
}
