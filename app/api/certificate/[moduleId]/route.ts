import { certificatePdf } from "@/server/certificate";
import { jsonError, readViewer } from "@/server/http";
import { requestManager, requestStaff } from "@/server/access";
import { getStaff, progressFor } from "@/server/repo";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ moduleId: string }> }) {
  const viewer = await readViewer(request);
  if (!viewer.ok) return jsonError("Sign in required.", 401);
  const { moduleId: raw } = await context.params;
  const moduleId = Number(raw);
  if (!Number.isInteger(moduleId) || moduleId < 1 || moduleId > 9) return jsonError("Unknown module.", 404);
  const url = new URL(request.url);
  const requestedId = url.searchParams.get("staffId");
  let staff = await requestStaff(request, viewer.viewer.stage);
  if (requestedId && requestedId !== staff?.id) {
    const manager = await requestManager(request, viewer.viewer.stage);
    if (!manager) return jsonError("Manager access is required to download another employee's certificate.", 401);
    staff = await getStaff(requestedId);
    if (!staff || staff.stage !== viewer.viewer.stage) return jsonError("Employee not found.", 404);
  }
  if (!staff) return jsonError("Choose your name and work email to continue.", 401);
  const progress = await progressFor(staff.id);
  const row = progress.find((item) => item.moduleId === moduleId);
  if (!row?.attested || row.attestedScore == null || !row.signedName || !row.signedAtEt) {
    return jsonError("Sign the attestation after a passing score to download the certificate.", 404);
  }
  const pdf = await certificatePdf({
    staff,
    moduleId,
    score: row.attestedScore,
    signedName: row.signedName,
    signedAtEt: row.signedAtEt,
  });
  const filename = `MMA-2026-Module-${moduleId}-Certificate.pdf`;
  return new Response(Buffer.from(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "private, no-store",
    },
  });
}
