import "server-only";
import { cookies } from "next/headers";
import type { AuthTokens } from "@/core/identity/domain";
import type { SessionStore } from "@/core/identity/ports";
import {
  decodeSession,
  decodeTenant,
  encodeSession,
  SessionCookie,
  sessionCookieOptions,
  TenantCookie,
  tenantCookieOptions,
} from "./session-cookies";

/**
 * Adaptador da porta SessionStore com os cookies do Next.js. Ler funciona em qualquer sítio do servidor;
 * gravar e apagar só em Server Actions e Route Handlers (regra do Next.js).
 */
export class CookieSessionStore implements SessionStore {
  // O que foi gravado neste pedido: o login guarda os tokens e chama /auth/me logo a seguir, antes de o browser
  // receber os cookies novos. undefined = ainda não gravado; null = apagado.
  private savedTokens: AuthTokens | null | undefined;
  private savedTenant: string | null | undefined;

  constructor(private readonly secure: boolean) {}

  async tokens(): Promise<AuthTokens | null> {
    return this.savedTokens !== undefined ? this.savedTokens : decodeSession((await cookies()).get(SessionCookie)?.value);
  }

  async save(tokens: AuthTokens, options?: { readonly persistent?: boolean }): Promise<void> {
    const persistent = options?.persistent ?? true;
    (await cookies()).set(SessionCookie, encodeSession(tokens, persistent), sessionCookieOptions(tokens, this.secure, persistent));
    this.savedTokens = tokens;
  }

  async clear(): Promise<void> {
    const jar = await cookies();
    jar.delete(SessionCookie);
    jar.delete(TenantCookie);
    this.savedTokens = null;
    this.savedTenant = null;
  }

  async activeTenantId(): Promise<string | null> {
    return this.savedTenant !== undefined ? this.savedTenant : decodeTenant((await cookies()).get(TenantCookie)?.value);
  }

  async setActiveTenantId(tenantId: string | null): Promise<void> {
    const jar = await cookies();
    if (tenantId) {
      jar.set(TenantCookie, tenantId, tenantCookieOptions(this.secure));
    } else {
      jar.delete(TenantCookie);
    }
    this.savedTenant = tenantId;
  }
}
