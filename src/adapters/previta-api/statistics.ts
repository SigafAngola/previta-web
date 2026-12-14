import type { StatisticsOverview, StatisticsRepository } from "@/core/statistics/overview";
import { ok, type Result } from "@/core/shared/result";
import type { PrevitaHttpClient } from "./http-client";

/** Contrato de GET /api/v1/statistics/overview (StatisticsOverviewDto da API). */
export interface StatisticsOverviewDto {
  readonly generatedAt: string;
  readonly scoped: boolean;
  readonly companies: StatisticsOverview["companies"];
  readonly workers: StatisticsOverview["workers"];
  readonly admissions: StatisticsOverview["admissions"];
  readonly capacity: StatisticsOverview["capacity"];
  readonly jobTitles: StatisticsOverview["jobTitles"];
  readonly members: StatisticsOverview["members"];
  readonly errors: StatisticsOverview["errors"];
  readonly clinical?: StatisticsOverview["clinical"];
}

export const toStatisticsOverview = (dto: StatisticsOverviewDto): StatisticsOverview => ({
  ...dto,
  clinical: dto.clinical ?? null,
  generatedAt: new Date(dto.generatedAt),
});

/** Adaptador da porta StatisticsRepository. */
export class ApiStatisticsRepository implements StatisticsRepository {
  constructor(private readonly http: PrevitaHttpClient) {}

  async overview(): Promise<Result<StatisticsOverview>> {
    const result = await this.http.get<StatisticsOverviewDto>("/statistics/overview");
    return result.ok ? ok(toStatisticsOverview(result.value)) : result;
  }
}
