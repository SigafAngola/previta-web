import type { Permission } from "../security/access";
import { FieldErrorsBuilder, isEmail } from "../shared/validation";
import type { FieldErrors } from "../shared/errors";

/** Par de tokens devolvido pelo login e pelo refresh. O access token dura 10 minutos; o refresh token só se usa uma vez. */
export interface AuthTokens {
  readonly accessToken: string;
  readonly accessTokenExpiresAt: Date;
  readonly refreshToken: string;
  readonly refreshTokenExpiresAt: Date;
  readonly sessionId: string;
}

/** Margem para renovar o access token antes de expirar, para não falhar a meio de um pedido. */
export const AccessTokenRenewalMarginMs = 60_000;

export type SessionState = "valid" | "renew" | "expired";

/** Decide o que fazer com a sessão guardada: usar, renovar com o refresh token, ou pedir novo login. */
export function sessionState(tokens: Pick<AuthTokens, "accessTokenExpiresAt" | "refreshTokenExpiresAt">, now: Date): SessionState {
  if (tokens.accessTokenExpiresAt.getTime() - AccessTokenRenewalMarginMs > now.getTime()) {
    return "valid";
  }
  return tokens.refreshTokenExpiresAt.getTime() > now.getTime() ? "renew" : "expired";
}

export interface Membership {
  readonly membershipId: string;
  readonly tenantId: string;
  readonly roles: readonly string[];
  readonly companyScope: readonly string[];
}

/** Utilizador autenticado, com as permissões efectivas no tenant activo. */
export interface CurrentUser {
  readonly id: string;
  readonly email: string;
  readonly displayName: string;
  readonly platformRole: string | null;
  readonly activeTenantId: string | null;
  readonly permissions: readonly string[];
  readonly memberships: readonly Membership[];
}

export function can(user: CurrentUser, permission: Permission): boolean {
  return user.permissions.includes(permission);
}

/** Com várias memberships e nenhuma escolhida, a API recusa operações de tenant (TENANT.REQUIRED). */
export function mustChooseTenant(user: CurrentUser): boolean {
  return user.activeTenantId === null && user.memberships.length > 1;
}

export function activeMembership(user: CurrentUser): Membership | undefined {
  return user.memberships.find((m) => m.tenantId === user.activeTenantId);
}

export interface UserSession {
  readonly id: string;
  readonly startedAt: Date;
  readonly lastUsedAt: Date;
  readonly expiresAt: Date;
  readonly userAgent: string | null;
  readonly current: boolean;
}

export type MemberStatus = "Active" | "Revoked";
export const MemberStatuses: readonly MemberStatus[] = ["Active", "Revoked"];
export const MemberSortFields = ["displayName", "email", "createdAt"] as const;

export interface Member {
  readonly membershipId: string;
  readonly userId: string;
  readonly email: string;
  readonly displayName: string;
  readonly roles: readonly string[];
  readonly companyScope: readonly string[];
  readonly status: MemberStatus;
}

export interface NewMember {
  readonly email: string;
  readonly displayName: string;
  readonly initialPassword: string;
  readonly roles: readonly string[];
  readonly companyScope: readonly string[];
}

/** Mínimo de caracteres da password inicial (Auth:MinPasswordLength na API). */
export const MinPasswordLength = 12;
export const DisplayNameMaxLength = 200;

export function validateCredentials(email: string, password: string): FieldErrors | null {
  const errors = new FieldErrorsBuilder()
    .check(isEmail(email.trim()), "email", "Indique um email válido.")
    .check(password.length > 0, "password", "Indique a password.");
  return errors.hasErrors ? errors.build() : null;
}

export function validateNewMember(input: NewMember): FieldErrors | null {
  const name = input.displayName.trim();
  const errors = new FieldErrorsBuilder()
    .check(isEmail(input.email.trim()), "email", "Indique um email válido.")
    .check(name.length > 0 && name.length <= DisplayNameMaxLength, "displayName", `O nome é obrigatório e tem no máximo ${DisplayNameMaxLength} caracteres.`)
    .check(input.initialPassword.length >= MinPasswordLength, "initialPassword", `A password inicial tem pelo menos ${MinPasswordLength} caracteres.`)
    .check(input.roles.length > 0, "roles", "Escolha pelo menos um papel.");
  return errors.hasErrors ? errors.build() : null;
}
