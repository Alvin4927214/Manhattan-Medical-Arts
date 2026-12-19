import { isOfficeId, isRoleId } from "@/content/practice";
import { assertWrite, jsonError, readJson, readViewer } from "@/server/http";
import { requestManager } from "@/server/access";
import { importCsv, legalName, normalizeEmail, normalizeName, upsertStaff } from "@/server/repo";

export const runtime = "nodejs";

async function gate(request: Request) {
  const blocked = assertWrite(request);
  if (blocked) return { error: blocked };
  const viewer = await readViewer(request);
  if (!viewer.ok) return { error: jsonError("Sign in required.", 401) };
  const manager = await requestManager(request, viewer.viewer);
  if (!manager) return { error: jsonError("Manager access code required.", 401) };
  return { stage: viewer.viewer.stage };
}

export async function POST(request: Request) {
  const access = await gate(request);
  if ("error" in access) return access.error;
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
  const email = typeof data.email === "string" ? normalizeEmail(data.email) : "";
  const office = typeof data.office === "string" ? data.office : "";
  const role = typeof data.role === "string" ? data.role : "";
  if (!fullName) return jsonError("Enter a first name and a last name.", 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError("Enter a work email.", 400);
  if (!isOfficeId(office) || !isRoleId(role)) return jsonError("Choose an office and a role.", 400);
  const staff = await upsertStaff({ stage: access.stage, firstName, lastName, email, office, role });
  return Response.json({ id: staff.id }, { headers: { "cache-control": "private, no-store" } });
}

export async function PUT(request: Request) {
  const access = await gate(request);
  if ("error" in access) return access.error;
  let body: unknown;
  try {
    body = await readJson(request, 400_000);
  } catch {
    return jsonError("The CSV could not be read.", 400);
  }
  const csv = typeof (body as { csv?: unknown }).csv === "string" ? (body as { csv: string }).csv : "";
  if (csv.length < 8 || csv.length > 350_000) return jsonError("Paste a CSV with a header and at least one row.", 400);
  const result = await importCsv(access.stage, csv);
  return Response.json(result, { headers: { "cache-control": "private, no-store" } });
}
