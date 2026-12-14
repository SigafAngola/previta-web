import { appError, endsSession, validationError } from "../shared/errors";
import { fail, ok, type Result } from "../shared/result";
import {
  mustChooseTenant,
  sessionState,
  validateCredentials,
  validateMemberAccess,
  validateNewMember,
  validatePasswordChange,
  validateRegistration,
  type AuthTokens,
  type CurrentUser,
  type Member,
  type MemberAccess,
  type NewMember,
  type PasswordChange,
  type Registration,
} from "./domain";
import type { AuthGateway, MemberListQuery, MemberRepository, SessionStore } from "./ports";

export type LoginOutcome = { readonly next: "home" } | { readonly next: "choose-tenant" };

/**
 * Inicia sessão, guarda os tokens e diz se o utilizador tem de escolher a organização.
 * `remember` = "Manter sessão iniciada": sem ele, a sessão acaba quando o browser fecha.
 */
export function makeLogin(deps: { auth: AuthGateway; session: SessionStore }) {
  return async (email: string, password: string, remember = true): Promise<Result<LoginOutcome>> => {
    const invalid = validateCredentials(email, password);
    if (invalid) {
      return fail(validationError(invalid));
    }

    const tokens = await deps.auth.login(email.trim(), password);
    if (!tokens.ok) {
      return tokens;
    }

    await deps.session.save(tokens.value, { persistent: remember });
    await deps.session.setActiveTenantId(null);

    const user = await deps.auth.currentUser();
    if (!user.ok) {
      return user;
    }

    if (user.value.memberships.length === 1) {
      await deps.session.setActiveTenantId(user.value.memberships[0].tenantId);
    }

    return ok(mustChooseTenant(user.value) ? { next: "choose-tenant" } : { next: "home" });
  };
}

/** Cria a organização e entra logo nela, como administrador. A sessão fica guardada ("manter sessão iniciada"). */
export function makeRegister(deps: { auth: AuthGateway; session: SessionStore }) {
  return async (input: Registration): Promise<Result<void>> => {
    const invalid = validateRegistration(input);
    if (invalid) {
      return fail(validationError(invalid));
    }

    const tokens = await deps.auth.register({
      organizationName: input.organizationName.trim(),
      displayName: input.displayName.trim(),
      email: input.email.trim(),
      password: input.password,
    });
    if (!tokens.ok) {
      return tokens;
    }

    await deps.session.save(tokens.value, { persistent: true });
    const user = await deps.auth.currentUser();
    await deps.session.setActiveTenantId(user.ok && user.value.memberships.length === 1 ? user.value.memberships[0].tenantId : null);
    return ok(undefined);
  };
}

/** Termina a sessão na API e apaga-a do browser, mesmo que a API já a tenha terminado. */
export function makeLogout(deps: { auth: AuthGateway; session: SessionStore }) {
  return async (everywhere = false): Promise<void> => {
    if (await deps.session.tokens()) {
      await (everywhere ? deps.auth.logoutAll() : deps.auth.logout());
    }
    await deps.session.clear();
  };
}

export type RenewOutcome =
  | { readonly kind: "unchanged" }
  | { readonly kind: "renewed"; readonly tokens: AuthTokens }
  | { readonly kind: "ended" };

/**
 * Renova o access token quando está perto de expirar. Não guarda nada: quem chama (o proxy) aplica o resultado
 * aos cookies da resposta, porque é o único sítio onde o Next.js deixa reescrevê-los antes da página.
 */
export function makeRenewSession(deps: { auth: Pick<AuthGateway, "refresh"> }) {
  return async (tokens: AuthTokens | null, now: Date): Promise<RenewOutcome> => {
    if (!tokens) {
      return { kind: "unchanged" };
    }

    switch (sessionState(tokens, now)) {
      case "valid":
        return { kind: "unchanged" };
      case "expired":
        return { kind: "ended" };
      case "renew": {
        const renewed = await deps.auth.refresh(tokens.refreshToken);
        if (renewed.ok) {
          return { kind: "renewed", tokens: renewed.value };
        }
        // Falha de rede: mantém a sessão e tenta no próximo pedido. Refresh recusado: a sessão acabou.
        return endsSession(renewed.error) ? { kind: "ended" } : { kind: "unchanged" };
      }
    }
  };
}

export function makeGetCurrentUser(deps: { auth: AuthGateway }) {
  return (): Promise<Result<CurrentUser>> => deps.auth.currentUser();
}

/** Muda a organização activa, desde que o utilizador seja membro dela. */
export function makeSelectTenant(deps: { auth: AuthGateway; session: SessionStore }) {
  return async (tenantId: string): Promise<Result<void>> => {
    const user = await deps.auth.currentUser();
    if (!user.ok) {
      return user;
    }
    if (!user.value.memberships.some((m) => m.tenantId === tenantId)) {
      return fail(appError("TENANT.NOT_MEMBER", "Não pertence a esta organização.", { status: 403 }));
    }
    await deps.session.setActiveTenantId(tenantId);
    return ok(undefined);
  };
}

export function makeListSessions(deps: { auth: AuthGateway }) {
  return () => deps.auth.sessions();
}

export function makeRevokeSession(deps: { auth: AuthGateway }) {
  return (sessionId: string) => deps.auth.revokeSession(sessionId);
}

export function makeListMembers(deps: { members: MemberRepository }) {
  return (query: MemberListQuery) => deps.members.list(query);
}

export function makeAddMember(deps: { members: MemberRepository }) {
  return async (input: NewMember): Promise<Result<Member>> => {
    const invalid = validateNewMember(input);
    if (invalid) {
      return fail(validationError(invalid));
    }
    return deps.members.add({ ...input, email: input.email.trim(), displayName: input.displayName.trim() });
  };
}

export function makeGetMember(deps: { members: MemberRepository }) {
  return (membershipId: string) => deps.members.get(membershipId);
}

export function makeChangeMemberAccess(deps: { members: MemberRepository }) {
  return async (membershipId: string, access: MemberAccess, expectedVersion?: number): Promise<Result<Member>> => {
    const invalid = validateMemberAccess(access);
    return invalid ? fail(validationError(invalid)) : deps.members.changeAccess(membershipId, access, expectedVersion);
  };
}

export function makeRevokeMember(deps: { members: MemberRepository }) {
  return (membershipId: string, expectedVersion?: number) => deps.members.revoke(membershipId, expectedVersion);
}

/** Muda a própria password. A confirmação só se verifica aqui; a API recebe a actual e a nova. */
export function makeChangePassword(deps: { auth: AuthGateway }) {
  return async (input: PasswordChange): Promise<Result<void>> => {
    const invalid = validatePasswordChange(input);
    return invalid ? fail(validationError(invalid)) : deps.auth.changePassword(input.currentPassword, input.newPassword);
  };
}
