import type { AuthTokens } from "@/core/identity/domain";

/**
 * Formato dos cookies de sessão, partilhado pelo proxy (renovação) e pelas Server Actions (login, logout).
 * Os tokens ficam num cookie httpOnly: o JavaScript do browser nunca os vê, por isso um XSS não os rouba.
 */
export const SessionCookie = "previta_session";
export const TenantCookie = "previta_tenant";

export interface CookieOptions {
  readonly httpOnly: true;
  readonly sameSite: "lax";
  readonly secure: boolean;
  readonly path: "/";
  readonly expires?: Date;
}

interface StoredSession {
  readonly at: string;
  readonly atExp: string;
  readonly rt: string;
  readonly rtExp: string;
  readonly sid: string;
  /** 0 = só até o browser fechar. Ausente = persistente (cookies anteriores a "Manter sessão iniciada"). */
  readonly p?: 0;
}

/** Sessão guardada no cookie: os tokens e se sobrevive ao fecho do browser. */
export interface StoredSessionState {
  readonly tokens: AuthTokens;
  readonly persistent: boolean;
}

export function encodeSession(tokens: AuthTokens, persistent = true): string {
  const stored: StoredSession = {
    at: tokens.accessToken,
    atExp: tokens.accessTokenExpiresAt.toISOString(),
    rt: tokens.refreshToken,
    rtExp: tokens.refreshTokenExpiresAt.toISOString(),
    sid: tokens.sessionId,
    ...(persistent ? {} : { p: 0 as const }),
  };
  return Buffer.from(JSON.stringify(stored), "utf8").toString("base64url");
}

/** Um cookie ilegível ou adulterado conta como sessão inexistente. */
export function decodeSession(value: string | undefined): AuthTokens | null {
  return readSession(value)?.tokens ?? null;
}

/** Como decodeSession, mas diz também se a sessão é persistente (o proxy precisa disso ao renovar). */
export function readSession(value: string | undefined): StoredSessionState | null {
  if (!value) {
    return null;
  }
  try {
    const stored = JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as Partial<StoredSession>;
    if (!stored.at || !stored.atExp || !stored.rt || !stored.rtExp || !stored.sid) {
      return null;
    }
    const tokens: AuthTokens = {
      accessToken: stored.at,
      accessTokenExpiresAt: new Date(stored.atExp),
      refreshToken: stored.rt,
      refreshTokenExpiresAt: new Date(stored.rtExp),
      sessionId: stored.sid,
    };
    return Number.isNaN(tokens.accessTokenExpiresAt.getTime()) || Number.isNaN(tokens.refreshTokenExpiresAt.getTime())
      ? null
      : { tokens, persistent: stored.p !== 0 };
  } catch {
    return null;
  }
}

/**
 * Persistente: o cookie vive tanto como o refresh token; depois disso é preciso novo login.
 * Não persistente: cookie de sessão do browser, apagado quando o browser fecha.
 */
export function sessionCookieOptions(tokens: AuthTokens, secure: boolean, persistent = true): CookieOptions {
  const base = { httpOnly: true, sameSite: "lax", secure, path: "/" } as const;
  return persistent ? { ...base, expires: tokens.refreshTokenExpiresAt } : base;
}

export function tenantCookieOptions(secure: boolean): CookieOptions {
  return { httpOnly: true, sameSite: "lax", secure, path: "/" };
}

const guidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Só identificadores no formato GUID chegam ao header X-Tenant-Id. */
export function decodeTenant(value: string | undefined): string | null {
  return value && guidPattern.test(value) ? value : null;
}
