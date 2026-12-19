import { gradeModule } from "@/server/grade";
import { assertWrite, jsonError, rateLimit, readJson, readViewer } from "@/server/http";
import { requestStaff } from "@/server/access";
import { recordAttempt } from "@/server/repo";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const blocked = assertWrite(request);
  if (blocked) return blocked;
  const viewer = await readViewer(request);
  if (!viewer.ok) return jsonError("Sign in required.", 401);
  const staff = await requestStaff(request, viewer.viewer.stage);
  if (!staff) return jsonError("Choose your name and work email to continue.", 401);
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return jsonError("The quiz could not be read.", 400);
  }
  const data = body as { moduleId?: unknown; selections?: unknown };
  const moduleId = Number(data.moduleId);
  if (!rateLimit(`quiz:${staff.id}:${moduleId}`, 20, 60 * 60 * 1000)) {
    return jsonError("Too many attempts this hour. Wait and try again.", 429);
  }
  const grade = gradeModule(moduleId, data.selections);
  if (!grade) return jsonError("Answer every question before submitting.", 400);
  const bestScore = await recordAttempt(staff.id, moduleId, grade.score, grade.correct, grade.total, grade.passed);
  return Response.json(
    {
      score: grade.score,
      correctCount: grade.correct,
      total: grade.total,
      passed: grade.passed,
      missed: grade.missed,
      bestScore,
    },
    { headers: { "cache-control": "private, no-store" } },
  );
}
