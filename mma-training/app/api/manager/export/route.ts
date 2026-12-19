import { jsonError } from "@/server/http";
import { openRead, requestManager } from "@/server/access";
import { writeAudit } from "@/server/accounts";
import { complianceCsv } from "@/server/repo";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const access = await openRead(request);
  if ("error" in access) return access.error;
  const manager = await requestManager(request, access.ctx);
  if (!manager) return jsonError("Sign in as a manager first.", 401);
  await writeAudit({ stage: access.ctx.stage, manager, action: "export_csv", detail: "Compliance CSV downloaded" });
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
