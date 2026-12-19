import { isOfficeId, isRoleId } from "@/content/practice";
import { jsonError, readJson } from "@/server/http";
import { openWrite, requestManager } from "@/server/access";
import { provisionStaff, writeAudit } from "@/server/accounts";
import { importCsv, legalName, normalizeEmail, normalizeName } from "@/server/repo";

export const runtime = "nodejs";

async function gate(request: Request) {
  const access = await openWrite(request);
  if ("error" in access) return access;
  const manager = await requestManager(request, access.ctx);
  if (!manager) return { error: jsonError("Sign in as a manager first.", 401) };
  return { stage: access.ctx.stage, manager };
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
  const staff = await provisionStaff({ stage: access.stage, firstName, lastName, email, office, role });
  await writeAudit({
    stage: access.stage,
    manager: access.manager,
    action: staff.created ? "add_employee" : "update_employee",
    target: staff.email,
    detail: staff.created ? "Invite code issued" : "Roster details updated",
  });
  return Response.json(
    { id: staff.id, inviteCode: staff.inviteCode, created: staff.created },
    { headers: { "cache-control": "private, no-store" } },
  );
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
  await writeAudit({
    stage: access.stage,
    manager: access.manager,
    action: "import_roster",
    detail: `Added ${result.created}, updated ${result.updated}`,
  });
  return Response.json(result, { headers: { "cache-control": "private, no-store" } });
}
