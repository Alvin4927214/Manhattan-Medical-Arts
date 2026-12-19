import { gradeModule } from "@/server/grade";
import { jsonError, rateLimit, readJson } from "@/server/http";
import { openWrite, requestStaff } from "@/server/access";
import { recordAttempt } from "@/server/repo";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const access = await openWrite(request);
  if ("error" in access) return access.error;
  const staff = await requestStaff(request, access.ctx);
  if (!staff) return jsonError("Choose your name and work email to continue.", 401);
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return jsonError("The quiz could not be read.", 400);
  }
  const data = body as { moduleId?: unknown; selections?: unknown };
  const moduleId = Number(data.moduleId);
  if (!(await rateLimit(`quiz:${staff.id}:${moduleId}`, 8, 60 * 60 * 1000))) {
    return jsonError("Too many attempts this hour. Wait and try again.", 429);
  }
  const grade = gradeModule(moduleId, data.selections);
  if (!grade) return jsonError("Answer every question before submitting.", 400);
  const bestScore = await recordAttempt(staff.id, moduleId, grade.score, grade.correct, grade.total, grade.passed);
  if (!grade.passed) {
    return Response.json({ passed: false }, { headers: { "cache-control": "private, no-store" } });
  }
  return Response.json(
    { passed: true, score: grade.score, bestScore, total: grade.total },
    { headers: { "cache-control": "private, no-store" } },
  );
}
