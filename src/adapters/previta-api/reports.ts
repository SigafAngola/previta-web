import type { ExamReportFilter, ReportRepository } from "@/core/reports/report";
import type { PrevitaHttpClient } from "./http-client";

/** Adaptador da porta ReportRepository: /api/v1/reports (CSV). */
export class ApiReportRepository implements ReportRepository {
  constructor(private readonly http: PrevitaHttpClient) {}

  exams(filter: ExamReportFilter) {
    return this.http.getFile("/reports/exams", { companyId: filter.companyId, from: filter.from, to: filter.to, status: filter.status });
  }

  aptitudeMap(companyId?: string) {
    return this.http.getFile("/reports/aptitude-map", { companyId });
  }
}
