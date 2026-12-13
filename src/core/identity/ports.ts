import type { Page, PageQuery } from "../shared/paging";
import type { Result } from "../shared/result";
import type { AuthTokens, CurrentUser, Member, MemberStatus, NewMember, UserSession } from "./domain";

/** Porta para a autenticação e as sessões do utilizador na API. */
export interface AuthGateway {
  login(email: string, password: string): Promise<Result<AuthTokens>>;
  refresh(refreshToken: string): Promise<Result<AuthTokens>>;
  logout(): Promise<Result<void>>;
  logoutAll(): Promise<Result<void>>;
  currentUser(): Promise<Result<CurrentUser>>;
  sessions(): Promise<Result<readonly UserSession[]>>;
  revokeSession(sessionId: string): Promise<Result<void>>;
}

/** Porta para guardar a sessão do browser (tokens e organização activa). Os tokens nunca chegam ao JavaScript do browser. */
export interface SessionStore {
  tokens(): Promise<AuthTokens | null>;
  save(tokens: AuthTokens): Promise<void>;
  clear(): Promise<void>;
  activeTenantId(): Promise<string | null>;
  setActiveTenantId(tenantId: string | null): Promise<void>;
}

export interface MemberListQuery extends PageQuery {
  readonly role?: string;
  readonly status?: MemberStatus;
}

/** Porta para os membros do tenant activo. */
export interface MemberRepository {
  list(query: MemberListQuery): Promise<Result<Page<Member>>>;
  add(member: NewMember): Promise<Result<Member>>;
}
