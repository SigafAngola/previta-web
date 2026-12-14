import type {
  ClinicalProfessional,
  ClinicalStaffQuery,
  ClinicalStaffRepository,
  NewClinicalProfessional,
  ProfessionalProfile,
} from "@/core/clinical/staff";
import { ok, type Result } from "@/core/shared/result";
import type { Page } from "@/core/shared/paging";
import { toPage, type PagedResultDto } from "./dtos";
import type { PrevitaHttpClient } from "./http-client";

type ClinicalProfessionalDto = Omit<ClinicalProfessional, "joinedAt"> & { readonly joinedAt: string };

export const toClinicalProfessional = (dto: ClinicalProfessionalDto): ClinicalProfessional => ({ ...dto, joinedAt: new Date(dto.joinedAt) });

const optional = (value: string) => (value.length > 0 ? value : null);

/** Adaptador da porta ClinicalStaffRepository: /api/v1/clinical/staff. */
export class ApiClinicalStaffRepository implements ClinicalStaffRepository {
  constructor(private readonly http: PrevitaHttpClient) {}

  async list(query: ClinicalStaffQuery): Promise<Result<Page<ClinicalProfessional>>> {
    const { page, pageSize, sort, q, role, status, registered } = query;
    const result = await this.http.get<PagedResultDto<ClinicalProfessionalDto>>("/clinical/staff", {
      page,
      pageSize,
      sort,
      q,
      role,
      status,
      registered: registered === undefined ? undefined : String(registered),
    });
    return result.ok ? ok(toPage(result.value, toClinicalProfessional)) : result;
  }

  async get(userId: string): Promise<Result<ClinicalProfessional>> {
    const result = await this.http.get<ClinicalProfessionalDto>(`/clinical/staff/${encodeURIComponent(userId)}`);
    return result.ok ? ok(toClinicalProfessional(result.value)) : result;
  }

  async register(input: NewClinicalProfessional): Promise<Result<ClinicalProfessional>> {
    const result = await this.http.post<ClinicalProfessionalDto>("/clinical/staff", {
      email: input.email,
      displayName: input.displayName,
      initialPassword: input.initialPassword,
      role: input.role,
      licenseNumber: input.licenseNumber,
      specialty: optional(input.specialty),
      phone: optional(input.phone),
    });
    return result.ok ? ok(toClinicalProfessional(result.value)) : result;
  }

  async updateProfile(userId: string, profile: ProfessionalProfile): Promise<Result<ClinicalProfessional>> {
    const result = await this.http.put<ClinicalProfessionalDto>(`/clinical/staff/${encodeURIComponent(userId)}`, {
      licenseNumber: profile.licenseNumber,
      specialty: optional(profile.specialty),
      phone: optional(profile.phone),
    });
    return result.ok ? ok(toClinicalProfessional(result.value)) : result;
  }
}
