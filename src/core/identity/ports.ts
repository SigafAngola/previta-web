import type { Page, PageQuery } from "../shared/paging";
import type { Result } from "../shared/result";
import type { AuthTokens, CurrentUser, Member, MemberAccess, MemberStatus, NewMember, Registration, UserSession } from "./domain";

/** Porta para a autenticação e as sessões do utilizador na API. */
export interface AuthGateway {
  login(email: string, password: string): Promise<Result<AuthTokens>>;
  /** Registo público: cria a organização e o seu primeiro administrador, já com sessão iniciada. */
  register(input: Omit<Registration, "confirmation">): Promise<Result<AuthTokens>>;
  refresh(refreshToken: string): Promise<Result<AuthTokens>>;
  logout(): Promise<Result<void>>;
  logoutAll(): Promise<Result<void>>;
  currentUser(): Promise<Result<CurrentUser>>;
  sessions(): Promise<Result<readonly UserSession[]>>;
  revokeSession(sessionId: string): Promise<Result<void>>;
  /** Muda a própria password; a API termina as outras sessões do utilizador. */
  changePassword(currentPassword: string, newPassword: string): Promise<Result<void>>;
}

/** Porta para guardar a sessão do browser (tokens e organização activa). Os tokens nunca chegam ao JavaScript do browser. */
export interface SessionStore {
  tokens(): Promise<AuthTokens | null>;
  /** persistent=false: a sessão acaba quando o browser fecha ("Manter sessão iniciada" desligado). */
  save(tokens: AuthTokens, options?: { readonly persistent?: boolean }): Promise<void>;
  clear(): Promise<void>;
  activeTenantId(): Promise<string | null>;
  setActiveTenantId(tenantId: string | null): Promise<void>;
}

export interface MemberListQuery extends PageQuery {
  readonly role?: string;
  readonly status?: MemberStatus;
}

/**
 * Porta para os membros do tenant activo. `expectedVersion` vai no If-Match: se outra pessoa alterou o membro
 * entretanto, a API responde CONCURRENCY.VERSION_MISMATCH em vez de sobrescrever.
 */
export interface MemberRepository {
  list(query: MemberListQuery): Promise<Result<Page<Member>>>;
  get(membershipId: string): Promise<Result<Member>>;
  add(member: NewMember): Promise<Result<Member>>;
  changeAccess(membershipId: string, access: MemberAccess, expectedVersion?: number): Promise<Result<Member>>;
  revoke(membershipId: string, expectedVersion?: number): Promise<Result<Member>>;
}
