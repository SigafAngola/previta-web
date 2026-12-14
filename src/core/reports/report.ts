import type { DownloadedFile, ExamStatus } from "../clinical/exam";
import { ExamStatuses, isDateOnly } from "../clinical/exam";
import { validationError, type FieldErrors } from "../shared/errors";
import { fail, type Result } from "../shared/result";
import { FieldErrorsBuilder } from "../shared/validation";

/**
 * Relatórios clínicos em CSV (abrem no Excel). Só levam o que a entidade empregadora pode ver: aptidão, restrições
 * e validade, nunca resultados nem notas clínicas. A API limita-os ao âmbito de empresas de quem exporta.
 */
export interface ExamReportFilter {
  readonly companyId?: string;
  /** aaaa-mm-dd: data de conclusão, marcação ou pedido do exame. */
  readonly from?: string;
  readonly to?: string;
  readonly status?: ExamStatus;
}

export interface ExamReportInput {
  readonly companyId: string;
  readonly from: string;
  readonly to: string;
  readonly status: string;
}

export interface ReportRepository {
  exams(filter: ExamReportFilter): Promise<Result<DownloadedFile>>;
  aptitudeMap(companyId?: string): Promise<Result<DownloadedFile>>;
}

export function validateExamReport(input: ExamReportInput): FieldErrors | null {
  const errors = new FieldErrorsBuilder()
    .check(input.from === "" || isDateOnly(input.from), "from", "Data inválida.")
    .check(input.to === "" || isDateOnly(input.to), "to", "Data inválida.")
    .check(input.from === "" || input.to === "" || input.from <= input.to, "to", "A data final tem de ser igual ou posterior à inicial.")
    .check(input.status === "" || (ExamStatuses as readonly string[]).includes(input.status), "status", "Estado inválido.");
  return errors.hasErrors ? errors.build() : null;
}

export function makeExportExamsReport(deps: { reports: ReportRepository }) {
  return async (input: ExamReportInput): Promise<Result<DownloadedFile>> => {
    const invalid = validateExamReport(input);
    if (invalid) {
      return fail(validationError(invalid));
    }
    return deps.reports.exams({
      companyId: input.companyId || undefined,
      from: input.from || undefined,
      to: input.to || undefined,
      status: (input.status || undefined) as ExamStatus | undefined,
    });
  };
}

export function makeExportAptitudeMap(deps: { reports: ReportRepository }) {
  return (companyId?: string) => deps.reports.aptitudeMap(companyId || undefined);
}
