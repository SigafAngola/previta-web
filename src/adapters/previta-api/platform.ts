import type { Member, NewMember } from "@/core/identity/domain";
import type { BillingPrice, PricingRepository } from "@/core/platform/pricing";
import type { NewTenant, Tenant, TenantRepository } from "@/core/platform/tenant";
import type { PageQuery } from "@/core/shared/paging";
import { ok, type Result } from "@/core/shared/result";
import { fromNewMember, toMember, toPage, type MemberViewDto, type PagedResultDto, type TenantDto } from "./dtos";
import type { PrevitaHttpClient } from "./http-client";

function map<TIn, TOut>(result: Result<TIn>, mapper: (value: TIn) => TOut): Result<TOut> {
  return result.ok ? ok(mapper(result.value)) : result;
}

const toTenant = (dto: TenantDto): Tenant => ({
  id: dto.id,
  name: dto.name,
  code: dto.code,
  status: dto.status,
  createdAt: new Date(dto.createdAt),
  updatedAt: new Date(dto.updatedAt),
  version: dto.version,
});

interface BillingPriceDto {
  id: string;
  annualAdhesionFee: number;
  pricePerEmployee: number;
  currency: string;
  effectiveFrom: string;
  notes: string;
  createdAt: string;
}

const toPrice = (dto: BillingPriceDto): BillingPrice => ({
  id: dto.id,
  annualAdhesionFee: Number(dto.annualAdhesionFee),
  pricePerEmployee: Number(dto.pricePerEmployee),
  currency: dto.currency,
  effectiveFrom: new Date(dto.effectiveFrom),
  notes: dto.notes ?? "",
  createdAt: new Date(dto.createdAt),
});

/** Adaptador da porta TenantRepository: /api/v1/platform/tenants (equipa PREVITA). */
export class ApiTenantRepository implements TenantRepository {
  constructor(private readonly http: PrevitaHttpClient) {}

  async create(tenant: NewTenant) {
    return map(await this.http.post<TenantDto>("/platform/tenants", tenant), toTenant);
  }

  async get(id: string) {
    return map(await this.http.get<TenantDto>(`/platform/tenants/${encodeURIComponent(id)}`), toTenant);
  }

  async addMember(tenantId: string, member: NewMember) {
    return map(await this.http.post<MemberViewDto>(`/platform/tenants/${encodeURIComponent(tenantId)}/members`, fromNewMember(member)), (dto): Member => toMember(dto));
  }
}

/** Adaptador da porta PricingRepository: /api/v1/platform/billing/prices. */
export class ApiPricingRepository implements PricingRepository {
  constructor(private readonly http: PrevitaHttpClient) {}

  async list(query: PageQuery) {
    const { page, pageSize } = query;
    return map(await this.http.get<PagedResultDto<BillingPriceDto>>("/platform/billing/prices", { page, pageSize }), (dto) => toPage(dto, toPrice));
  }

  async create(price: { annualAdhesionFee: number; pricePerEmployee: number; notes: string }) {
    return map(await this.http.post<BillingPriceDto>("/platform/billing/prices", price), toPrice);
  }
}
