import type { SurveillanceQuery, SurveillanceRepository, SurveillanceRow } from "@/core/clinical/surveillance";
import { ok, type Result } from "@/core/shared/result";
import type { Page } from "@/core/shared/paging";
import { toPage, type PagedResultDto } from "./dtos";
import type { PrevitaHttpClient } from "./http-client";

type SurveillanceRowDto = Omit<SurveillanceRow, "lastCompletedAt" | "nextScheduledFor"> & {
  readonly lastCompletedAt: string | null;
  readonly nextScheduledFor: string | null;
};

const date = (value: string | null) => (value ? new Date(value) : null);

export const toSurveillanceRow = (dto: SurveillanceRowDto): SurveillanceRow => ({
  ...dto,
  lastCompletedAt: date(dto.lastCompletedAt),
  nextScheduledFor: date(dto.nextScheduledFor),
});

/** Adaptador da porta SurveillanceRepository: /api/v1/clinical/surveillance. */
export class ApiSurveillanceRepository implements SurveillanceRepository {
  constructor(private readonly http: PrevitaHttpClient) {}

  async list(query: SurveillanceQuery): Promise<Result<Page<SurveillanceRow>>> {
    const { page, pageSize, sort, q, status, outcome, companyId } = query;
    const result = await this.http.get<PagedResultDto<SurveillanceRowDto>>("/clinical/surveillance", { page, pageSize, sort, q, status, outcome, companyId });
    return result.ok ? ok(toPage(result.value, toSurveillanceRow)) : result;
  }
}
