import { jsonError, readJson } from "@/server/http";
import { openWrite, requestManager } from "@/server/access";
import { createManager, removeManager, writeAudit } from "@/server/accounts";
import { normalizeEmail, normalizeName } from "@/server/repo";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const access = await openWrite(request);
  if ("error" in access) return access.error;
  const manager = await requestManager(request, access.ctx);
  if (!manager) return jsonError("Sign in as a manager first.", 401);
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return jsonError("The form could not be read.", 400);
  }
  const data = body as { fullName?: unknown; email?: unknown; passphrase?: unknown };
  const fullName = typeof data.fullName === "string" ? normalizeName(data.fullName) : "";
  const email = typeof data.email === "string" ? normalizeEmail(data.email) : "";
  const passphrase = typeof data.passphrase === "string" ? data.passphrase : "";
  if (fullName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || passphrase.length < 8) {
    return jsonError("Enter a name, email, and a passphrase of at least 8 characters.", 400);
  }
  try {
    const created = await createManager({ stage: access.ctx.stage, fullName, email, passphrase });
    await writeAudit({ stage: access.ctx.stage, manager, action: "add_manager", target: created.email });
    return Response.json({ id: created.id }, { headers: { "cache-control": "private, no-store" } });
  } catch {
    return jsonError("That manager could not be added.", 400);
  }
}

export async function DELETE(request: Request) {
  const access = await openWrite(request);
  if ("error" in access) return access.error;
  const manager = await requestManager(request, access.ctx);
  if (!manager) return jsonError("Sign in as a manager first.", 401);
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return jsonError("The form could not be read.", 400);
  }
  const id = typeof (body as { id?: unknown }).id === "string" ? (body as { id: string }).id : "";
  const removed = await removeManager(access.ctx.stage, id);
  if (!removed) return jsonError("That manager cannot be removed.", 400);
  await writeAudit({ stage: access.ctx.stage, manager, action: "remove_manager", target: id });
  return Response.json({ ok: true }, { headers: { "cache-control": "private, no-store" } });
}
