import { NextResponse, type NextRequest } from "next/server";
import { container } from "@/composition/container";

/** A API já não aceita a sessão: apaga os cookies locais e volta ao login. Não chama a API. */
export async function GET(request: NextRequest) {
  await container().session.clear();
  return NextResponse.redirect(new URL("/login?sessao=terminada", request.url));
}
