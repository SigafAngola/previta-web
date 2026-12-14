import { container } from "@/composition/container";
import { checked, requireUser } from "../../../../_lib/session";

/** Logótipo da empresa, pedido à API com a sessão do utilizador (a API aplica o âmbito de empresas). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const [, { id }] = await Promise.all([requireUser(), params]);
  const result = checked(await container().getCompanyLogo(id));
  if (!result.ok) {
    return new Response(null, { status: result.error.status ?? 404 });
  }

  const logo = result.value;
  return new Response(new Blob([logo.bytes as BlobPart], { type: logo.contentType }), {
    status: 200,
    headers: { "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff" },
  });
}
