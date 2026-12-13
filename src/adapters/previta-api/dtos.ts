import type { AuthTokens, CurrentUser, Member, MemberStatus, NewMember, UserSession } from "@/core/identity/domain";
import type { Company, CompanyStatus } from "@/core/organization/company";
import type { Tenant } from "@/core/platform/tenant";
import type { Page } from "@/core/shared/paging";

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
  platformRole: string | null;
  activeTenantId: string | null;
  permissions: string[];
  memberships: { membershipId: string; tenantId: string; roles: string[]; companyScope: string[] }[];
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
}

export interface CompanyDto {
  id: string;
  name: string;
  taxNumber: string;
  status: string;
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
  platformRole: dto.platformRole,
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
});

export const toCompany = (dto: CompanyDto): Company => ({
  id: dto.id,
  name: dto.name,
  taxNumber: dto.taxNumber,
  status: dto.status as CompanyStatus,
  createdAt: new Date(dto.createdAt),
  version: dto.version,
});

export const toTenant = (dto: TenantDto): Tenant => ({
  id: dto.id,
  name: dto.name,
  code: dto.code,
  status: dto.status,
  createdAt: new Date(dto.createdAt),
  updatedAt: new Date(dto.updatedAt),
  version: dto.version,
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
  companyScope: member.companyScope.length > 0 ? member.companyScope : null,
});
