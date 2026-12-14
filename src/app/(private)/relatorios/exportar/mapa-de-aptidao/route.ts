import type { NextRequest } from "next/server";
import { container } from "@/composition/container";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { checked, requireUser } from "../../../../_lib/session";
import { download } from "../download";

export async function GET(request: NextRequest) {
  const user = await requireUser();
  if (!can(user, Permissions.ClinicalExamsRead)) {
    return new Response(null, { status: 403 });
  }
  const result = checked(await container().exportAptitudeMap(request.nextUrl.searchParams.get("companyId") ?? undefined));
  return download(request, result);
}
