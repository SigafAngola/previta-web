import type { License, LicenseRepository } from "@/core/billing/license";
import { ok, type Result } from "@/core/shared/result";
import type { PrevitaHttpClient } from "./http-client";

interface LicenseDto {
  readonly id: string;
  readonly targetId: string;
  readonly target: string;
  readonly status: string;
  readonly proofName: string;
  readonly contentType: string;
  readonly proofLength: number;
  readonly submittedAt: string;
  readonly validFrom: string | null;
  readonly validUntil: string | null;
  readonly reviewedBy: string | null;
  readonly reviewedAt: string | null;
  readonly rejectionReason: string | null;
  readonly version: number;
}

const date = (value: string | null) => (value ? new Date(value) : null);
const toLicense = (dto: LicenseDto): License => ({
  ...dto,
  submittedAt: new Date(dto.submittedAt),
  reviewedAt: date(dto.reviewedAt),
});

/** A API devolve o histórico paginado ({ items, page, ... }); o ecrã mostra as licenças mais recentes. */
type LicensePage = { readonly items: readonly LicenseDto[] };
const HistoryQuery = { page: 1, pageSize: 100, sort: "-submittedAt" } as const;

function mapList(result: Result<LicensePage | LicenseDto[]>, listMapper: (dto: LicenseDto) => License): Result<License[]> {
  if (!result.ok) return result;
  const items = Array.isArray(result.value) ? result.value : (result.value.items ?? []);
  return ok(items.map(listMapper));
}
function mapOne(result: Result<LicenseDto>): Result<License> {
  return result.ok ? ok(toLicense(result.value)) : result;
}

export class ApiLicenseRepository implements LicenseRepository {
  constructor(private readonly http: PrevitaHttpClient) {}

  async listOrganization(companyId?: string) {
    return mapList(await this.http.get<LicensePage>("/billing/organization/licenses", companyId ? { ...HistoryQuery, companyId } : HistoryQuery), toLicense);
  }
  async submitOrganization(proof: File, companyId?: string) {
    const form = new FormData();
    form.set("proof", proof, proof.name);
    return mapOne(await this.http.postMultipart<LicenseDto>("/billing/organization/licenses", form, companyId ? { query: { companyId } } : undefined));
  }
  async getOrganization(licenseId: string, companyId?: string) {
    return mapOne(await this.http.get<LicenseDto>(`/billing/organization/licenses/${encodeURIComponent(licenseId)}`, companyId ? { companyId } : undefined));
  }
  async getProofOrganization(licenseId: string, companyId?: string) {
    return await this.http.getFile(`/billing/organization/licenses/${encodeURIComponent(licenseId)}/proof`, companyId ? { companyId } : undefined);
  }
  async approveOrganization(licenseId: string, validFrom: string, validUntil: string, companyId?: string, expectedVersion?: number) {
    const path = `/billing/organization/licenses/${encodeURIComponent(licenseId)}/approve`;
    return mapOne(await this.http.post<LicenseDto>(path, { validFrom, validUntil }, { query: companyId ? { companyId } : undefined, ifMatch: expectedVersion }));
  }
  async rejectOrganization(licenseId: string, reason: string, companyId?: string, expectedVersion?: number) {
    const path = `/billing/organization/licenses/${encodeURIComponent(licenseId)}/reject`;
    return mapOne(await this.http.post<LicenseDto>(path, { reason }, { query: companyId ? { companyId } : undefined, ifMatch: expectedVersion }));
  }
  async listCompany(companyId: string) {
    return mapList(await this.http.get<LicensePage>(`/billing/companies/${encodeURIComponent(companyId)}/licenses`, HistoryQuery), toLicense);
  }
  async submitCompany(companyId: string, proof: File) {
    const form = new FormData();
    form.set("proof", proof, proof.name);
    return mapOne(await this.http.postMultipart<LicenseDto>(`/billing/companies/${encodeURIComponent(companyId)}/licenses`, form));
  }
  async getCompany(companyId: string, licenseId: string) {
    return mapOne(await this.http.get<LicenseDto>(`/billing/companies/${encodeURIComponent(companyId)}/licenses/${encodeURIComponent(licenseId)}`));
  }
  async getProofCompany(companyId: string, licenseId: string) {
    return await this.http.getFile(`/billing/companies/${encodeURIComponent(companyId)}/licenses/${encodeURIComponent(licenseId)}/proof`);
  }
  async approveCompany(companyId: string, licenseId: string, validFrom: string, validUntil: string, expectedVersion?: number) {
    const path = `/billing/companies/${encodeURIComponent(companyId)}/licenses/${encodeURIComponent(licenseId)}/approve`;
    return mapOne(await this.http.post<LicenseDto>(path, { validFrom, validUntil }, { ifMatch: expectedVersion }));
  }
  async rejectCompany(companyId: string, licenseId: string, reason: string, expectedVersion?: number) {
    const path = `/billing/companies/${encodeURIComponent(companyId)}/licenses/${encodeURIComponent(licenseId)}/reject`;
    return mapOne(await this.http.post<LicenseDto>(path, { reason }, { ifMatch: expectedVersion }));
  }
}
