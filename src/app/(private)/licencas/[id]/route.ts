import { NextRequest } from "next/server";
import { container } from "@/composition/container";
import { checked, requireUser } from "../../../_lib/session";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const [user, { id }] = await Promise.all([requireUser(), params]);
  if (!can(user, Permissions.OrganizationManage)) {
    return new Response(null, { status: 403 });
  }
  const companyId = request.nextUrl.searchParams.get("companyId") || undefined;
  const result = checked(companyId ? await container().getLicenseProofCompany(companyId, id) : await container().getLicenseProofOrganization(id));
  if (!result.ok) return new Response(null, { status: result.error.status ?? 404 });

  const proof = result.value;
  const blob = new Blob([proof.bytes as BlobPart], { type: proof.contentType });
  return new Response(blob, {
    status: 200,
    headers: {
      "Content-Disposition": `inline; filename="${proof.fileName.replace(/["\\]/g, "_")}"`,
    },
  });
}
