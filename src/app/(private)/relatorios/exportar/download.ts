import { NextResponse } from "next/server";
import type { DownloadedFile } from "@/core/clinical/exam";
import type { Result } from "@/core/shared/result";

/** Devolve o CSV como anexo; em erro volta à página de relatórios com o código (a página mostra a mensagem). */
export function download(request: Request, result: Result<DownloadedFile>): Response {
  if (!result.ok) {
    const back = new URL("/relatorios", request.url);
    back.searchParams.set("erro", result.error.code);
    return NextResponse.redirect(back, 303);
  }

  const file = result.value;
  const ascii = file.fileName.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
  return new Response(new Blob([file.bytes as BlobPart], { type: file.contentType }), {
    status: 200,
    headers: {
      "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
