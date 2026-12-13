import { NextResponse, type NextRequest } from "next/server";
import { container } from "@/composition/container";

/** Falta escolher a organização, ou a escolhida já não é válida: esquece-a e mostra a escolha. */
export async function GET(request: NextRequest) {
  await container().session.setActiveTenantId(null);
  return NextResponse.redirect(new URL("/organizacao", request.url));
}
