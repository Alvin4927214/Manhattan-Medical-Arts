import { LESSONS } from "@/content/lessons";
import { assertWrite, jsonError, rateLimit, readJson, readViewer } from "@/server/http";
import { requestStaff } from "@/server/access";
import { reflectionsFor, saveReflections } from "@/server/repo";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const blocked = assertWrite(request);
  if (blocked) return blocked;
  const viewer = await readViewer(request);
  if (!viewer.ok) return jsonError("Sign in required.", 401);
  const staff = await requestStaff(request, viewer.viewer.stage);
  if (!staff) return jsonError("Choose your name and work email to continue.", 401);
  if (!rateLimit(`reflect:${staff.id}`, 60, 60 * 60 * 1000)) return jsonError("Too many saves. Wait a few minutes.", 429);
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return jsonError("The form could not be read.", 400);
  }
  const data = body as { moduleId?: unknown; entries?: unknown };
  const moduleId = Number(data.moduleId);
  const lesson = LESSONS[moduleId];
  if (!lesson) return jsonError("Unknown module.", 404);
  const allowed = new Set(lesson.filter((block) => block.t === "prompt").map((block) => block.id));
  if (!Array.isArray(data.entries) || data.entries.length > 20) return jsonError("Nothing to save.", 400);
  const entries: { id: string; body: string }[] = [];
  for (const entry of data.entries) {
    if (!entry || typeof entry !== "object") return jsonError("Nothing to save.", 400);
    const id = "id" in entry && typeof entry.id === "string" ? entry.id : "";
    const text = "body" in entry && typeof entry.body === "string" ? entry.body : "";
    if (!allowed.has(id) || text.length > 4000) return jsonError("That response could not be saved.", 400);
    entries.push({ id, body: text });
  }
  await saveReflections(staff.id, moduleId, entries);
  const saved = await reflectionsFor(staff.id, moduleId);
  return Response.json({ ok: true, saved }, { headers: { "cache-control": "private, no-store" } });
}
