import { NextResponse, type NextRequest } from "next/server";
import { PrevitaHttpClient } from "@/adapters/previta-api/http-client";
import { ApiAuthGateway } from "@/adapters/previta-api/repositories";
import {
  encodeSession,
  readSession,
  SessionCookie,
  sessionCookieOptions,
  TenantCookie,
} from "@/adapters/session/session-cookies";
import { loadConfig } from "@/composition/config";
import type { AuthTokens } from "@/core/identity/domain";
import { makeRenewSession, type RenewOutcome } from "@/core/identity/use-cases";

/**
 * Corre antes de cada página e Server Action:
 * - sem sessão, manda para /login (e de /login para / quando já há sessão);
 * - renova o access token quando está perto de expirar e grava os cookies novos.
 *   É o único sítio onde dá para reescrever cookies antes de a página ler a sessão.
 * Isto é só a verificação optimista: quem autoriza é sempre a API, em cada pedido.
 */

const PublicPaths = ["/login", "/registar", "/recuperar-password"];

// O refresh token só pode ser usado uma vez: reutilizá-lo revoga a sessão na API. Pedidos em paralelo com o mesmo
// token (navegação e prefetch) partilham a mesma renovação. Funciona dentro de um processo; com várias réplicas
// do frontend é preciso afinidade de sessão.
const renewals = new Map<string, { readonly outcome: Promise<RenewOutcome>; readonly until: number }>();
const RenewalReuseMs = 30_000;

function renewOnce(tokens: AuthTokens): Promise<RenewOutcome> {
  const now = Date.now();
  for (const [key, entry] of renewals) {
    if (entry.until < now) {
      renewals.delete(key);
    }
  }

  const existing = renewals.get(tokens.refreshToken);
  if (existing) {
    return existing.outcome;
  }

  const config = loadConfig();
  const renew = makeRenewSession({
    auth: new ApiAuthGateway(new PrevitaHttpClient({ baseUrl: config.apiUrl, timeoutMs: config.apiTimeoutMs })),
  });
  const outcome = renew(tokens, new Date(now));
  renewals.set(tokens.refreshToken, { outcome, until: now + RenewalReuseMs });
  return outcome;
}

function toLogin(request: NextRequest): NextResponse {
  const url = new URL("/login", request.url);
  const path = request.nextUrl.pathname;
  if (path !== "/") {
    url.searchParams.set("next", path + request.nextUrl.search);
  }
  return NextResponse.redirect(url);
}

function endSession(response: NextResponse): NextResponse {
  response.cookies.delete(SessionCookie);
  response.cookies.delete(TenantCookie);
  return response;
}

export async function proxy(request: NextRequest) {
  const isPublic = PublicPaths.includes(request.nextUrl.pathname);
  const stored = readSession(request.cookies.get(SessionCookie)?.value);
  const tokens = stored?.tokens ?? null;

  if (!tokens) {
    return isPublic ? NextResponse.next() : endSession(toLogin(request));
  }

  const outcome = await renewOnce(tokens);

  if (outcome.kind === "ended") {
    return endSession(isPublic ? NextResponse.next() : toLogin(request));
  }

  if (isPublic) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (outcome.kind === "unchanged") {
    return NextResponse.next();
  }

  // A página lê os cookies do pedido: actualiza-os já, além de os mandar ao browser na resposta.
  // A renovação mantém a escolha do login ("Manter sessão iniciada").
  const persistent = stored?.persistent ?? true;
  const value = encodeSession(outcome.tokens, persistent);
  request.cookies.set(SessionCookie, value);
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set(SessionCookie, value, sessionCookieOptions(outcome.tokens, loadConfig().secureCookies, persistent));
  return response;
}

export const config = {
  // Tudo menos ficheiros estáticos e imagens optimizadas.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|.*\\.(?:png|jpg|jpeg|svg|webp|ico|css|js|woff2?)$).*)"],
};
