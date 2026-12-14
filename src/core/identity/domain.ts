import { isTenantRole, scopeRule, type Permission } from "../security/access";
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
  readonly tenantName: string;
  readonly tenantCode: string;
  /** "Active" ou "Suspended": num tenant suspenso a API recusa as operações (TENANT.INACTIVE). */
  readonly tenantStatus: string;
  readonly roles: readonly string[];
  readonly companyScope: readonly string[];
}

/** Utilizador autenticado, com as permissões efectivas no tenant activo. */
export interface CurrentUser {
  readonly id: string;
  readonly email: string;
  readonly displayName: string;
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

/** Membership limitada a algumas empresas (ex.: administrador de empresa): só dá acesso dentro delas. */
export function isScoped(user: CurrentUser): boolean {
  return (activeMembership(user)?.companyScope.length ?? 0) > 0;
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
  /** Versão da membership, para o If-Match das alterações. */
  readonly version: number;
}

/** Papel (um só) e âmbito de empresas de um membro, substituídos de uma vez. */
export interface MemberAccess {
  readonly roles: readonly string[];
  readonly companyScope: readonly string[];
}

/** Um papel por membro; ADMIN sem empresas (vê todas) e MANAGER com pelo menos uma (ADR-022). */
function checkAccess(errors: FieldErrorsBuilder, access: MemberAccess): FieldErrorsBuilder {
  const [role] = access.roles;
  if (access.roles.length !== 1 || role === undefined || !isTenantRole(role)) {
    return errors.add("roles", "Escolha um papel.");
  }
  const rule = scopeRule(role);
  return errors
    .check(rule !== "none" || access.companyScope.length === 0, "companyScope", "Um administrador tem acesso a todas as empresas: não escolha empresas.")
    .check(rule !== "required" || access.companyScope.length > 0, "companyScope", "Escolha pelo menos uma empresa para o administrador de empresa.");
}

export function validateMemberAccess(access: MemberAccess): FieldErrors | null {
  const errors = checkAccess(new FieldErrorsBuilder(), access);
  return errors.hasErrors ? errors.build() : null;
}

export interface PasswordChange {
  readonly currentPassword: string;
  readonly newPassword: string;
  /** Repetição da nova password, só verificada aqui (a API não a recebe). */
  readonly confirmation: string;
}

export function validatePasswordChange(input: PasswordChange): FieldErrors | null {
  const errors = new FieldErrorsBuilder()
    .check(input.currentPassword.length > 0, "currentPassword", "Indique a palavra-passe actual.")
    .check(input.newPassword.length >= MinPasswordLength, "newPassword", `A nova palavra-passe tem pelo menos ${MinPasswordLength} caracteres.`)
    .check(input.newPassword === input.confirmation, "confirmation", "As palavras-passe não coincidem.");
  if (input.currentPassword.length > 0 && input.newPassword === input.currentPassword) {
    errors.add("newPassword", "A nova palavra-passe tem de ser diferente da actual.");
  }
  return errors.hasErrors ? errors.build() : null;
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
    .check(password.length > 0, "password", "Indique a palavra-passe.");
  return errors.hasErrors ? errors.build() : null;
}

export function validateNewMember(input: NewMember): FieldErrors | null {
  const name = input.displayName.trim();
  const errors = new FieldErrorsBuilder()
    .check(isEmail(input.email.trim()), "email", "Indique um email válido.")
    .check(name.length > 0 && name.length <= DisplayNameMaxLength, "displayName", `O nome é obrigatório e tem no máximo ${DisplayNameMaxLength} caracteres.`)
    .check(input.initialPassword.length >= MinPasswordLength, "initialPassword", `A palavra-passe inicial tem pelo menos ${MinPasswordLength} caracteres.`);
  checkAccess(errors, input);
  return errors.hasErrors ? errors.build() : null;
}

/** Registo público: cria a organização e a conta de quem a regista, que fica administrador. */
export interface Registration {
  readonly organizationName: string;
  readonly displayName: string;
  readonly email: string;
  readonly password: string;
  /** Repetição da password, só verificada aqui. */
  readonly confirmation: string;
}

export const OrganizationNameMaxLength = 200;

export function validateRegistration(input: Registration): FieldErrors | null {
  const organization = input.organizationName.trim();
  const name = input.displayName.trim();
  const errors = new FieldErrorsBuilder()
    .check(organization.length > 0 && organization.length <= OrganizationNameMaxLength, "organizationName", `O nome da organização é obrigatório e tem no máximo ${OrganizationNameMaxLength} caracteres.`)
    .check(name.length > 0 && name.length <= DisplayNameMaxLength, "displayName", `O seu nome é obrigatório e tem no máximo ${DisplayNameMaxLength} caracteres.`)
    .check(isEmail(input.email.trim()), "email", "Indique um email válido.")
    .check(input.password.length >= MinPasswordLength, "password", `A palavra-passe tem pelo menos ${MinPasswordLength} caracteres.`)
    .check(input.password === input.confirmation, "confirmation", "As palavras-passe não coincidem.");
  return errors.hasErrors ? errors.build() : null;
}
