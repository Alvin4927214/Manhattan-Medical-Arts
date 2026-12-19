import { jsonError } from "@/server/http";
import { openRead, requestManager } from "@/server/access";
import { complianceCsv } from "@/server/repo";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const access = await openRead(request);
  if ("error" in access) return access.error;
  const manager = await requestManager(request, access.ctx);
  if (!manager) return jsonError("Manager access code required.", 401);
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return jsonError("Forbidden.", 403);
  const csv = await complianceCsv(access.ctx.stage);
  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": "attachment; filename=\"mma-compliance-2026.csv\"",
      "cache-control": "private, no-store",
    },
  });
}
