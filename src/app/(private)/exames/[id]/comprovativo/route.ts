import { container } from "@/composition/container";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { checked, requireUser } from "../../../../_lib/session";

/** Descarga do comprovativo do exame (o RH apresenta-o à IGT). A API audita cada descarga. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const [user, { id }] = await Promise.all([requireUser(), params]);
  if (!can(user, Permissions.ClinicalExamsRead)) {
    return new Response(null, { status: 403 });
  }

  const result = checked(await container().getExamDocument(id));
  if (!result.ok) return new Response(null, { status: result.error.status ?? 404 });

  const file = result.value;
  const ascii = file.fileName.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
  return new Response(new Blob([file.bytes as BlobPart], { type: file.contentType }), {
    status: 200,
    headers: {
      "Content-Disposition": `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
