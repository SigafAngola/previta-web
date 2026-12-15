import type { AuthGateway, MemberListQuery, MemberRepository } from "@/core/identity/ports";
import type { MemberAccess, NewMember, Registration } from "@/core/identity/domain";
import type { CompanyListQuery, CompanyRepository, NewCompany } from "@/core/organization/company";
import type { OrganizationRepository } from "@/core/organization/organization";
import type { WorkerListQuery, WorkerPayload, WorkerRepository } from "@/core/organization/worker";
import { ok, type Result } from "@/core/shared/result";
import type { ErrorReportListQuery, ErrorReportRepository } from "@/core/support/error-report";
import {
  fromMemberAccess,
  fromNewMember,
  toCompany,
  toCompanySubscription,
  type CompanySubscriptionDto,
  toCurrentUser,
  toErrorReport,
  toMember,
  toOrganization,
  toPage,
  toSession,
  toTokens,
  toWorker,
  type CompanyDto,
  type ErrorReportDto,
  type MeDto,
  type MemberViewDto,
  type PagedResultDto,
  type SessionDto,
  type TenantDto,
  type TokenPairDto,
  type WorkerDto,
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

  async register(input: Omit<Registration, "confirmation">) {
    return map(await this.http.post<TokenPairDto>("/auth/register", input, { anonymous: true }), toTokens);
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
    // A API devolve uma página ({ items, ... }); aceita também a lista simples das versões antigas.
    const result = await this.http.get<PagedResultDto<SessionDto> | SessionDto[]>("/auth/sessions", { page: 1, pageSize: 100, sort: "-lastUsedAt" });
    return map(result, (dto) => (Array.isArray(dto) ? dto : dto.items).map(toSession));
  }

  revokeSession(sessionId: string) {
    return this.http.delete(`/auth/sessions/${encodeURIComponent(sessionId)}`);
  }

  changePassword(currentPassword: string, newPassword: string) {
    return this.http.post<void>("/auth/change-password", { currentPassword, newPassword });
  }
}

const memberQuery = ({ page, pageSize, sort, q, role, status }: MemberListQuery) => ({ page, pageSize, sort, q, role, status });

/** Adaptador da porta MemberRepository: /api/v1/members. */
export class ApiMemberRepository implements MemberRepository {
  constructor(private readonly http: PrevitaHttpClient) {}

  async list(query: MemberListQuery) {
    return map(await this.http.get<PagedResultDto<MemberViewDto>>("/members", memberQuery(query)), (dto) => toPage(dto, toMember));
  }

  async get(membershipId: string) {
    return map(await this.http.get<MemberViewDto>(`/members/${encodeURIComponent(membershipId)}`), toMember);
  }

  async add(member: NewMember) {
    return map(await this.http.post<MemberViewDto>("/members", fromNewMember(member)), toMember);
  }

  async changeAccess(membershipId: string, access: MemberAccess, expectedVersion?: number) {
    const path = `/members/${encodeURIComponent(membershipId)}`;
    return map(await this.http.patch<MemberViewDto>(path, fromMemberAccess(access), { ifMatch: expectedVersion }), toMember);
  }

  async revoke(membershipId: string, expectedVersion?: number) {
    const path = `/members/${encodeURIComponent(membershipId)}/revoke`;
    return map(await this.http.post<MemberViewDto>(path, undefined, { ifMatch: expectedVersion }), toMember);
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

  /** multipart/form-data por causa do logótipo obrigatório. */
  async create(company: NewCompany) {
    const form = new FormData();
    form.set("name", company.name);
    form.set("taxNumber", company.taxNumber);
    form.set("email", company.email);
    form.set("phone", company.phone);
    form.set("address", company.address);
    form.set("contactName", company.contactName);
    form.set("employeeLimit", company.employeeLimit);
    if (company.logo) {
      form.set("logo", company.logo, company.logo instanceof File ? company.logo.name : "logo");
    }
    return map(await this.http.postMultipart<CompanyDto>("/companies", form), toCompany);
  }

  async getLogo(id: string) {
    return map(await this.http.getFile(`/companies/${encodeURIComponent(id)}/logo`), (file) => ({ bytes: file.bytes, contentType: file.contentType }));
  }

  async getSubscription(id: string) {
    return map(await this.http.get<CompanySubscriptionDto>(`/companies/${encodeURIComponent(id)}/subscription`), toCompanySubscription);
  }

  async rename(id: string, name: string, expectedVersion?: number) {
    return map(await this.http.patch<CompanyDto>(`/companies/${encodeURIComponent(id)}`, { name }, { ifMatch: expectedVersion }), toCompany);
  }

  async deactivate(id: string, expectedVersion?: number) {
    return map(await this.http.post<CompanyDto>(`/companies/${encodeURIComponent(id)}/deactivate`, undefined, { ifMatch: expectedVersion }), toCompany);
  }

  async activate(id: string, expectedVersion?: number) {
    return map(await this.http.post<CompanyDto>(`/companies/${encodeURIComponent(id)}/activate`, undefined, { ifMatch: expectedVersion }), toCompany);
  }

  async setWorkerLimit(id: string, maxWorkers: number | null, expectedVersion?: number) {
    const path = `/companies/${encodeURIComponent(id)}/worker-limit`;
    return map(await this.http.put<CompanyDto>(path, { maxWorkers }, { ifMatch: expectedVersion }), toCompany);
  }
}

/** Adaptador da porta OrganizationRepository: /api/v1/organization (a organização activa). */
export class ApiOrganizationRepository implements OrganizationRepository {
  constructor(private readonly http: PrevitaHttpClient) {}

  async current() {
    return map(await this.http.get<TenantDto>("/organization"), toOrganization);
  }

  async rename(name: string, expectedVersion?: number) {
    return map(await this.http.patch<TenantDto>("/organization", { name }, { ifMatch: expectedVersion }), toOrganization);
  }
}

/** Adaptador da porta WorkerRepository: /api/v1/workers. */
export class ApiWorkerRepository implements WorkerRepository {
  constructor(private readonly http: PrevitaHttpClient) {}

  async list(query: WorkerListQuery) {
    const { page, pageSize, sort, q, status, companyId, fullName, documentNumber, employeeNumber, jobTitle, createdDate } = query;
    return map(
      await this.http.get<PagedResultDto<WorkerDto>>("/workers", {
        page,
        pageSize,
        sort,
        q,
        status,
        companyId,
        fullName,
        documentNumber,
        employeeNumber,
        jobTitle,
        createdDate,
      }),
      (dto) => toPage(dto, toWorker),
    );
  }

  async get(id: string) {
    return map(await this.http.get<WorkerDto>(`/workers/${encodeURIComponent(id)}`), toWorker);
  }

  async create(companyId: string, worker: WorkerPayload) {
    return map(await this.http.post<WorkerDto>("/workers", { companyId, ...worker }), toWorker);
  }

  async update(id: string, worker: WorkerPayload, expectedVersion?: number) {
    return map(await this.http.patch<WorkerDto>(`/workers/${encodeURIComponent(id)}`, worker, { ifMatch: expectedVersion }), toWorker);
  }

  async deactivate(id: string, expectedVersion?: number) {
    return map(await this.http.post<WorkerDto>(`/workers/${encodeURIComponent(id)}/deactivate`, undefined, { ifMatch: expectedVersion }), toWorker);
  }

  async activate(id: string, expectedVersion?: number) {
    return map(await this.http.post<WorkerDto>(`/workers/${encodeURIComponent(id)}/activate`, undefined, { ifMatch: expectedVersion }), toWorker);
  }
}

/** Adaptador da porta ErrorReportRepository: /api/v1/support/errors. */
export class ApiErrorReportRepository implements ErrorReportRepository {
  constructor(private readonly http: PrevitaHttpClient) {}

  async list(query: ErrorReportListQuery) {
    const { page, pageSize, sort, q, status } = query;
    return map(await this.http.get<PagedResultDto<ErrorReportDto>>("/support/errors", { page, pageSize, sort, q, status }), (dto) =>
      toPage(dto, toErrorReport),
    );
  }

  async find(reference: string) {
    return map(await this.http.get<ErrorReportDto>(`/support/errors/${encodeURIComponent(reference)}`), toErrorReport);
  }
}
