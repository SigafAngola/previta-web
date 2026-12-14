import type { Page, PageQuery } from "../shared/paging";
import type { Result } from "../shared/result";
import type { Aptitude, ExamKind } from "./exam";

/**
 * Vigilância de saúde (GET /clinical/surveillance): um trabalhador activo por linha, pelo último exame concluído.
 * Vencido = a validade já passou; a vencer = vence nos próximos 30 dias; em falta (não conforme) = vencido ou sem exame.
 */
export type SurveillanceStatus = "Valid" | "Expiring" | "Expired" | "NeverExamined";
export type SurveillanceFilterStatus = SurveillanceStatus | "NonCompliant";
export type ExamOutcome = "Approved" | "Failed";

export const ExpiringDays = 30;

export const SurveillanceStatusLabels: Readonly<Record<SurveillanceStatus, string>> = {
  Valid: "Válido",
  Expiring: "A vencer",
  Expired: "Vencido",
  NeverExamined: "Sem exame",
};

export const ExamOutcomeLabels: Readonly<Record<ExamOutcome, string>> = {
  Approved: "Aprovado",
  Failed: "Reprovado",
};

export const SurveillanceFilterStatuses: readonly SurveillanceFilterStatus[] = ["Expired", "Expiring", "NeverExamined", "NonCompliant", "Valid"];
export const ExamOutcomes: readonly ExamOutcome[] = ["Approved", "Failed"];
export const SurveillanceSortFields = ["urgency", "validUntil", "workerName", "companyName"] as const;

export interface SurveillanceRow {
  readonly workerId: string;
  readonly workerName: string;
  readonly documentNumber: string | null;
  readonly jobTitle: string | null;
  readonly companyId: string;
  readonly companyName: string;
  readonly status: SurveillanceStatus;
  readonly compliant: boolean;
  readonly outcome: ExamOutcome | null;
  readonly lastExamId: string | null;
  readonly lastKind: ExamKind | null;
  readonly lastCompletedAt: Date | null;
  readonly aptitude: Aptitude | null;
  readonly restrictions: string | null;
  /** aaaa-mm-dd */
  readonly validUntil: string | null;
  /** Negativo = vencido há esses dias. */
  readonly daysToExpiry: number | null;
  readonly hasDocument: boolean;
  readonly nextExamId: string | null;
  readonly nextScheduledFor: Date | null;
  readonly hasPendingRequest: boolean;
}

export interface SurveillanceQuery extends PageQuery {
  readonly status?: SurveillanceFilterStatus;
  readonly outcome?: ExamOutcome;
  readonly companyId?: string;
}

export interface SurveillanceRepository {
  list(query: SurveillanceQuery): Promise<Result<Page<SurveillanceRow>>>;
}

export function makeListSurveillance(deps: { surveillance: SurveillanceRepository }) {
  return (query: SurveillanceQuery) => deps.surveillance.list(query);
}

/** Texto do prazo: "vence hoje", "vence em 12 dias", "vencido há 3 dias". */
export function expiryText(days: number | null): string {
  if (days === null) {
    return "Sem validade";
  }
  if (days === 0) {
    return "Vence hoje";
  }
  if (days > 0) {
    return days === 1 ? "Vence amanhã" : `Vence em ${days} dias`;
  }
  return days === -1 ? "Vencido há 1 dia" : `Vencido há ${-days} dias`;
}

export const isSurveillanceFilterStatus = (value: unknown): value is SurveillanceFilterStatus =>
  typeof value === "string" && (SurveillanceFilterStatuses as readonly string[]).includes(value);

export const isExamOutcome = (value: unknown): value is ExamOutcome => typeof value === "string" && (ExamOutcomes as readonly string[]).includes(value);
