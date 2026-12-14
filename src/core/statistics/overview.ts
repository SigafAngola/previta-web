import type { Result } from "../shared/result";

/**
 * Números do painel (GET /statistics/overview, ADR-024 da API). Limitados ao âmbito de empresas de quem consulta;
 * `members` e `errors` vêm nulos sem a permissão respectiva ("sem acesso" é diferente de "sem dados").
 * Os períodos são em UTC: um mês é "AAAA-MM-01" e um dia "AAAA-MM-DD".
 */
export interface StatisticsOverview {
  readonly generatedAt: Date;
  readonly scoped: boolean;
  readonly companies: CompanyTotals;
  readonly workers: WorkerTotals;
  readonly admissions: readonly MonthlyCount[];
  readonly capacity: readonly CompanyLoad[];
  readonly jobTitles: RankedCounts;
  readonly members: MemberTotals | null;
  readonly errors: ErrorTotals | null;
  /** Medicina do trabalho; nulo sem clinical.exams.read. */
  readonly clinical: ClinicalTotals | null;
}

/**
 * Medicina do trabalho no âmbito de quem consulta. A vigilância conta os trabalhadores activos pelo último exame
 * concluído de cada um: o que a empresa mostra à Inspecção Geral do Trabalho (IGT).
 */
export interface ClinicalTotals {
  readonly exams: ExamStatusTotals;
  readonly surveillance: SurveillanceTotals;
  readonly aptitude: AptitudeTotals;
  /** Exames concluídos por mês, 12 meses. */
  readonly completed: readonly MonthlyCount[];
  /** Concluídos nos últimos 12 meses, por motivo (ExamKind). */
  readonly completedByKind: readonly NamedCount[];
  /** Vigilância por empresa, as que precisam de mais atenção primeiro. */
  readonly byCompany: readonly CompanySurveillance[];
}

export interface ExamStatusTotals {
  readonly requested: number;
  readonly scheduled: number;
  readonly scheduledNext7Days: number;
  readonly scheduledOverdue: number;
  readonly completed: number;
  readonly completedWithDocument: number;
  readonly cancelled: number;
}

/** Trabalhadores activos pelo último exame concluído (regra única na API: Surveillance). */
export interface SurveillanceTotals {
  readonly activeWorkers: number;
  /** Aptidão válida por mais de 30 dias. */
  readonly upToDate: number;
  /** Vence nos próximos 30 dias. */
  readonly expiring: number;
  /** A data de validade já passou. */
  readonly expired: number;
  readonly neverExamined: number;
  /** Apto ou apto com restrições. */
  readonly approved: number;
  /** Inapto ou inapto temporariamente. */
  readonly failed: number;
  /** Activos que não estão vencidos nem sem exame (0–100). */
  readonly compliancePercent: number;
}

export interface AptitudeTotals {
  readonly fit: number;
  readonly fitWithRestrictions: number;
  readonly temporarilyUnfit: number;
  readonly unfit: number;
}

export interface CompanySurveillance {
  readonly id: string;
  readonly name: string;
  readonly activeWorkers: number;
  readonly upToDate: number;
  readonly expiring: number;
  readonly expired: number;
  readonly neverExamined: number;
  readonly approved: number;
  readonly failed: number;
  readonly pending: number;
  readonly compliancePercent: number;
}

/** Nível da conformidade, para a cor e o texto (nunca só a cor). */
export function complianceLevel(percent: number): "good" | "warning" | "danger" {
  return percent >= 90 ? "good" : percent >= 70 ? "warning" : "danger";
}

/** Trabalhadores que precisam de exame já: aptidão expirada ou nunca examinados. */
export function needingExam(s: Pick<SurveillanceTotals, "expired" | "neverExamined">): number {
  return s.expired + s.neverExamined;
}

export interface CompanyTotals {
  readonly total: number;
  readonly active: number;
  readonly inactive: number;
  readonly withLimit: number;
  readonly atLimit: number;
}

export interface WorkerTotals {
  readonly total: number;
  readonly active: number;
  readonly inactive: number;
  readonly limitedCapacity: number;
  readonly limitedActive: number;
}

export interface MonthlyCount {
  readonly month: string;
  readonly count: number;
}

export interface CompanyLoad {
  readonly id: string;
  readonly name: string;
  readonly activeWorkers: number;
  readonly maxWorkers: number | null;
}

export interface NamedCount {
  readonly name: string;
  readonly count: number;
}

export interface RankedCounts {
  readonly top: readonly NamedCount[];
  readonly other: number;
  readonly unspecified: number;
}

export interface MemberTotals {
  readonly active: number;
  readonly revoked: number;
  readonly byRole: readonly NamedCount[];
}

export interface DailyErrors {
  readonly day: string;
  readonly client: number;
  readonly server: number;
}

export interface ErrorTotals {
  readonly total: number;
  readonly clientErrors: number;
  readonly serverErrors: number;
  readonly daily: readonly DailyErrors[];
  readonly topCodes: readonly NamedCount[];
}

/** Porta para /statistics/overview. */
export interface StatisticsRepository {
  overview(): Promise<Result<StatisticsOverview>>;
}

export function makeGetStatistics(deps: { statistics: StatisticsRepository }) {
  return () => deps.statistics.overview();
}

/** Admissões do mês actual e a diferença para o anterior (o último ponto da série é o mês actual). */
export function admissionsTrend(admissions: readonly MonthlyCount[]): { current: number; previous: number; change: number } {
  const current = admissions.at(-1)?.count ?? 0;
  const previous = admissions.at(-2)?.count ?? 0;
  return { current, previous, change: current - previous };
}

/** Ocupação de uma empresa com limite, de 0 a 1 (pode passar de 1 se o limite baixou depois). */
export function occupancy(load: CompanyLoad): number | null {
  if (load.maxWorkers === null) {
    return null;
  }
  return load.maxWorkers > 0 ? load.activeWorkers / load.maxWorkers : 1;
}

export function isAtLimit(load: CompanyLoad): boolean {
  return load.maxWorkers !== null && load.activeWorkers >= load.maxWorkers;
}

/**
 * Máximo "redondo" para o eixo e as marcas intermédias (0, metade, máximo), sempre inteiros: 1, 2, 5 × 10ⁿ.
 * Com tudo a zero, o eixo vai até 1 para as colunas ficarem rasas em vez de desaparecerem.
 */
export function axisScale(values: readonly number[]): { max: number; ticks: number[] } {
  const peak = Math.max(0, ...values);
  if (peak <= 0) {
    return { max: 1, ticks: [0, 1] };
  }
  const magnitude = 10 ** Math.floor(Math.log10(peak));
  const max = [1, 2, 5, 10].map((step) => step * magnitude).find((candidate) => candidate >= peak) ?? 10 * magnitude;
  const half = max / 2;
  return { max, ticks: Number.isInteger(half) && half > 0 ? [0, half, max] : [0, max] };
}

/** Parte de um total em percentagem inteira (0 sem total). */
export function percentOf(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}
