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
  const params = request.nextUrl.searchParams;
  const result = checked(
    await container().exportExamsReport({
      companyId: params.get("companyId") ?? "",
      from: params.get("from") ?? "",
      to: params.get("to") ?? "",
      status: params.get("status") ?? "",
    }),
  );
  return download(request, result);
}
