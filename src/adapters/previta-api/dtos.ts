import type { AuthTokens, CurrentUser, Member, MemberAccess, MemberStatus, NewMember, UserSession } from "@/core/identity/domain";
import type { Company, CompanyStatus, CompanySubscription } from "@/core/organization/company";
import type { Organization } from "@/core/organization/organization";
import { isGender, type Worker, type WorkerStatus } from "@/core/organization/worker";
import type { Page } from "@/core/shared/paging";
import type { ErrorReport } from "@/core/support/error-report";

// Contratos JSON da PREVITA API (camelCase, datas ISO 8601). Só este ficheiro conhece a forma dos DTOs.

export interface TokenPairDto {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  sessionId: string;
}

export interface MeDto {
  id: string;
  email: string;
  displayName: string;
  activeTenantId: string | null;
  permissions: string[];
  memberships: {
    membershipId: string;
    tenantId: string;
    tenantName: string;
    tenantCode: string;
    tenantStatus: string;
    roles: string[];
    companyScope: string[];
  }[];
}

export interface SessionDto {
  id: string;
  startedAt: string;
  lastUsedAt: string;
  expiresAt: string;
  userAgent: string | null;
  current: boolean;
}

export interface MemberViewDto {
  membershipId: string;
  userId: string;
  email: string;
  displayName: string;
  roles: string[];
  companyScope: string[];
  status: string;
  version: number;
}

export interface CompanyDto {
  id: string;
  name: string;
  taxNumber: string;
  email: string;
  phone: string;
  address: string;
  contactName: string;
  logoUrl: string | null;
  employeeLimit: number | null;
  status: string;
  maxWorkers: number | null;
  activeWorkers: number;
  createdAt: string;
  version: number;
}

export interface TenantDto {
  id: string;
  name: string;
  code: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface WorkerDto {
  id: string;
  companyId: string;
  companyName: string;
  fullName: string;
  documentNumber: string | null;
  jobTitle: string | null;
  gender: string | null;
  birthDate: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  employeeNumber: string | null;
  status: string;
  createdAt: string;
  version: number;
}

export interface ErrorReportDto {
  id: string;
  reference: string;
  occurredAt: string;
  status: number;
  code: string;
  message: string;
  note: string | null;
  method: string;
  path: string;
  userId: string | null;
  userEmail: string | null;
  userDisplayName: string | null;
}

export interface PagedResultDto<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
}

export const toTokens = (dto: TokenPairDto): AuthTokens => ({
  accessToken: dto.accessToken,
  accessTokenExpiresAt: new Date(dto.accessTokenExpiresAt),
  refreshToken: dto.refreshToken,
  refreshTokenExpiresAt: new Date(dto.refreshTokenExpiresAt),
  sessionId: dto.sessionId,
});

export const toCurrentUser = (dto: MeDto): CurrentUser => ({
  id: dto.id,
  email: dto.email,
  displayName: dto.displayName,
  activeTenantId: dto.activeTenantId,
  permissions: dto.permissions,
  memberships: dto.memberships,
});

export const toSession = (dto: SessionDto): UserSession => ({
  id: dto.id,
  startedAt: new Date(dto.startedAt),
  lastUsedAt: new Date(dto.lastUsedAt),
  expiresAt: new Date(dto.expiresAt),
  userAgent: dto.userAgent,
  current: dto.current,
});

export const toMember = (dto: MemberViewDto): Member => ({
  membershipId: dto.membershipId,
  userId: dto.userId,
  email: dto.email,
  displayName: dto.displayName,
  roles: dto.roles,
  companyScope: dto.companyScope,
  status: dto.status as MemberStatus,
  version: dto.version,
});

export const toCompany = (dto: CompanyDto): Company => ({
  id: dto.id,
  name: dto.name,
  taxNumber: dto.taxNumber,
  email: dto.email ?? "",
  phone: dto.phone ?? "",
  address: dto.address ?? "",
  contactName: dto.contactName ?? "",
  hasLogo: Boolean(dto.logoUrl),
  employeeLimit: dto.employeeLimit ?? null,
  status: dto.status as CompanyStatus,
  maxWorkers: dto.maxWorkers,
  activeWorkers: dto.activeWorkers,
  createdAt: new Date(dto.createdAt),
  version: dto.version,
});

export const toOrganization = (dto: TenantDto): Organization => ({
  id: dto.id,
  name: dto.name,
  code: dto.code,
  status: dto.status,
  createdAt: new Date(dto.createdAt),
  version: dto.version,
});

export const toWorker = (dto: WorkerDto): Worker => ({
  id: dto.id,
  companyId: dto.companyId,
  companyName: dto.companyName,
  fullName: dto.fullName,
  documentNumber: dto.documentNumber,
  jobTitle: dto.jobTitle,
  gender: isGender(dto.gender) ? dto.gender : null,
  birthDate: dto.birthDate,
  address: dto.address,
  phone: dto.phone,
  email: dto.email,
  employeeNumber: dto.employeeNumber,
  status: dto.status as WorkerStatus,
  createdAt: new Date(dto.createdAt),
  version: dto.version,
});

export const toErrorReport = (dto: ErrorReportDto): ErrorReport => ({
  id: dto.id,
  reference: dto.reference,
  occurredAt: new Date(dto.occurredAt),
  status: dto.status,
  code: dto.code,
  message: dto.message,
  note: dto.note,
  method: dto.method,
  path: dto.path,
  userEmail: dto.userEmail,
  userDisplayName: dto.userDisplayName,
});

export const toPage = <TDto, T>(dto: PagedResultDto<TDto>, map: (item: TDto) => T): Page<T> => ({
  items: dto.items.map(map),
  page: dto.page,
  pageSize: dto.pageSize,
  totalCount: dto.totalCount,
  totalPages: dto.totalPages,
  hasNextPage: dto.hasNextPage,
});

export const fromNewMember = (member: NewMember) => ({
  email: member.email,
  displayName: member.displayName,
  initialPassword: member.initialPassword,
  roles: member.roles,
  companyScope: member.companyScope,
});

export const fromMemberAccess = (access: MemberAccess) => ({ roles: access.roles, companyScope: access.companyScope });

export interface CompanySubscriptionDto {
  status: string;
  employeeLimit: number;
  baseEmployeeLimit: number;
  periodStart: string;
  periodEnd: string;
  annualAdhesionFee: number;
  pricePerEmployee: number;
  totalAmount: number;
  outstandingAmount: number;
  currency: string;
}

export const toCompanySubscription = (dto: CompanySubscriptionDto): CompanySubscription => ({
  status: dto.status,
  employeeLimit: dto.employeeLimit,
  baseEmployeeLimit: dto.baseEmployeeLimit,
  periodStart: dto.periodStart,
  periodEnd: dto.periodEnd,
  annualAdhesionFee: Number(dto.annualAdhesionFee),
  pricePerEmployee: Number(dto.pricePerEmployee),
  totalAmount: Number(dto.totalAmount),
  outstandingAmount: Number(dto.outstandingAmount),
  currency: dto.currency,
});
