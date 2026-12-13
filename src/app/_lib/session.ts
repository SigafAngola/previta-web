import "server-only";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import type { CurrentUser } from "@/core/identity/domain";
import { endsSession, needsTenant, type AppError } from "@/core/shared/errors";
import type { Result } from "@/core/shared/result";

/**
 * Sessão terminada na API (logout noutro dispositivo, revogação): os cookies ainda existem, por isso
 * passa por /sessao/terminar, que os apaga. Ir directamente para /login criava um ciclo com o proxy.
 */
export function redirectOnAuthError(error: AppError): void {
  if (endsSession(error)) {
    redirect("/sessao/terminar");
  }
  if (needsTenant(error)) {
    redirect("/sessao/organizacao");
  }
}

/** Utilizador autenticado, ou redirecciona para o login. Uma chamada a /auth/me por pedido (container usa cache). */
export async function requireUser(): Promise<CurrentUser> {
  const result = await container().currentUser();
  if (!result.ok) {
    redirectOnAuthError(result.error);
    throw new Error(`Não foi possível obter o utilizador: ${result.error.code}`);
  }
  return result.value;
}

/** Para páginas: trata sessão e organização; os outros erros ficam para a página mostrar. */
export function checked<T>(result: Result<T>): Result<T> {
  if (!result.ok) {
    redirectOnAuthError(result.error);
  }
  return result;
}

/** Só aceita caminhos internos, para o ?next= do login não servir de redireccionamento aberto. */
export function safeNextPath(value: string | undefined | null): string | null {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") ? value : null;
}
