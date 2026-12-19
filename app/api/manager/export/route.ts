import { jsonError, readViewer } from "@/server/http";
import { requestManager } from "@/server/access";
import { complianceCsv } from "@/server/repo";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const viewer = await readViewer(request);
  if (!viewer.ok) return jsonError("Sign in required.", 401);
  const manager = await requestManager(request, viewer.viewer.stage);
  if (!manager) return jsonError("Manager access code required.", 401);
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return jsonError("Forbidden.", 403);
  const csv = await complianceCsv(viewer.viewer.stage);
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": "attachment; filename=\"mma-compliance-2026.csv\"",
      "cache-control": "private, no-store",
    },
  });
}
