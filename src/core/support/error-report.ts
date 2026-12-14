import { validationError } from "../shared/errors";
import type { Page, PageQuery } from "../shared/paging";
import { fail, type Result } from "../shared/result";

/**
 * Erro que um utilizador da organização recebeu, encontrado pela "Referência" que lhe foi mostrada (ADR-023 da API).
 * `note` é a razão interna (ex.: "password errada", "conta bloqueada"), para o administrador poder ajudar.
 */
export interface ErrorReport {
  readonly id: string;
  readonly reference: string;
  readonly occurredAt: Date;
  readonly status: number;
  readonly code: string;
  readonly message: string;
  readonly note: string | null;
  readonly method: string;
  readonly path: string;
  readonly userEmail: string | null;
  readonly userDisplayName: string | null;
}

export const ErrorReportSortFields = ["occurredAt", "status", "code"] as const;

export interface ErrorReportListQuery extends PageQuery {
  readonly status?: number;
}

/** Porta para /support/errors (só administradores). */
export interface ErrorReportRepository {
  list(query: ErrorReportListQuery): Promise<Result<Page<ErrorReport>>>;
  find(reference: string): Promise<Result<ErrorReport>>;
}

const referencePattern = /^[a-z0-9._:-]{1,64}$/;

/** Aceita a referência como a pessoa a copiou: com espaços, "Referência:" à frente ou em maiúsculas. */
export function normalizeReference(raw: string): string {
  return raw.trim().replace(/^refer[eê]ncia:?\s*/i, "").trim().toLowerCase();
}

export function makeListErrorReports(deps: { reports: ErrorReportRepository }) {
  return (query: ErrorReportListQuery) => deps.reports.list(query);
}

export function makeFindErrorReport(deps: { reports: ErrorReportRepository }) {
  return async (raw: string): Promise<Result<ErrorReport>> => {
    const reference = normalizeReference(raw);
    return referencePattern.test(reference)
      ? deps.reports.find(reference)
      : fail(validationError({ ref: ["A referência tem só letras e dígitos, como aparece na mensagem de erro."] }));
  };
}

/** Grupo do erro, para a cor e o filtro: do lado de quem pediu (4xx) ou do servidor (5xx). */
export function errorSide(status: number): "client" | "server" {
  return status >= 500 ? "server" : "client";
}
