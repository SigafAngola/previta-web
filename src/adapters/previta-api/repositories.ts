import type { AuthGateway, MemberListQuery, MemberRepository } from "@/core/identity/ports";
import type { NewMember } from "@/core/identity/domain";
import type { CompanyListQuery, CompanyRepository, NewCompany } from "@/core/organization/company";
import type { NewTenant, TenantRepository } from "@/core/platform/tenant";
import { ok, type Result } from "@/core/shared/result";
import {
  fromNewMember,
  toCompany,
  toCurrentUser,
  toMember,
  toPage,
  toSession,
  toTenant,
  toTokens,
  type CompanyDto,
  type MeDto,
  type MemberViewDto,
  type PagedResultDto,
  type SessionDto,
  type TenantDto,
  type TokenPairDto,
} from "./dtos";
import type { PrevitaHttpClient } from "./http-client";

function map<TIn, TOut>(result: Result<TIn>, mapper: (value: TIn) => TOut): Result<TOut> {
  return result.ok ? ok(mapper(result.value)) : result;
}

/** Adaptador da porta AuthGateway: /api/v1/auth. */
export class ApiAuthGateway implements AuthGateway {
  constructor(private readonly http: PrevitaHttpClient) {}

  async login(email: string, password: string) {
    return map(await this.http.post<TokenPairDto>("/auth/login", { email, password }, { anonymous: true }), toTokens);
  }

  async refresh(refreshToken: string) {
    return map(await this.http.post<TokenPairDto>("/auth/refresh", { refreshToken }, { anonymous: true }), toTokens);
  }

  logout() {
    return this.http.post<void>("/auth/logout");
  }

  logoutAll() {
    return this.http.post<void>("/auth/logout-all");
  }

  async currentUser() {
    return map(await this.http.get<MeDto>("/auth/me"), toCurrentUser);
  }

  async sessions() {
    return map(await this.http.get<SessionDto[]>("/auth/sessions"), (list) => list.map(toSession));
  }

  revokeSession(sessionId: string) {
    return this.http.delete(`/auth/sessions/${encodeURIComponent(sessionId)}`);
  }
}

/** Adaptador da porta MemberRepository: /api/v1/members. */
export class ApiMemberRepository implements MemberRepository {
  constructor(private readonly http: PrevitaHttpClient) {}

  async list(query: MemberListQuery) {
    const { page, pageSize, sort, q, role, status } = query;
    return map(await this.http.get<PagedResultDto<MemberViewDto>>("/members", { page, pageSize, sort, q, role, status }), (dto) =>
      toPage(dto, toMember),
    );
  }

  async add(member: NewMember) {
    return map(await this.http.post<MemberViewDto>("/members", fromNewMember(member)), toMember);
  }
}

/** Adaptador da porta CompanyRepository: /api/v1/companies. */
export class ApiCompanyRepository implements CompanyRepository {
  constructor(private readonly http: PrevitaHttpClient) {}

  async list(query: CompanyListQuery) {
    const { page, pageSize, sort, q, status } = query;
    return map(await this.http.get<PagedResultDto<CompanyDto>>("/companies", { page, pageSize, sort, q, status }), (dto) =>
      toPage(dto, toCompany),
    );
  }

  async get(id: string) {
    return map(await this.http.get<CompanyDto>(`/companies/${encodeURIComponent(id)}`), toCompany);
  }

  async create(company: NewCompany) {
    return map(await this.http.post<CompanyDto>("/companies", company), toCompany);
  }
}

/** Adaptador da porta TenantRepository: /api/v1/platform/tenants. */
export class ApiTenantRepository implements TenantRepository {
  constructor(private readonly http: PrevitaHttpClient) {}

  async create(tenant: NewTenant) {
    return map(await this.http.post<TenantDto>("/platform/tenants", tenant), toTenant);
  }

  async get(id: string) {
    return map(await this.http.get<TenantDto>(`/platform/tenants/${encodeURIComponent(id)}`), toTenant);
  }

  async addMember(tenantId: string, member: NewMember) {
    return map(await this.http.post<MemberViewDto>(`/platform/tenants/${encodeURIComponent(tenantId)}/members`, fromNewMember(member)), toMember);
  }
}
