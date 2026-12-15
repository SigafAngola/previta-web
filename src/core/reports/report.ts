import type { DownloadedFile, ExamStatus } from "../clinical/exam";
import { ExamStatuses, isDateOnly } from "../clinical/exam";
import { validationError, type FieldErrors } from "../shared/errors";
import { fail, type Result } from "../shared/result";
import { FieldErrorsBuilder, isEmail } from "../shared/validation";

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
  send(request: ReportSendRequest): Promise<Result<ReportSent>>;
}

/** Relatórios que se podem enviar por email (os mesmos que se exportam). */
export const ReportKinds = ["Exams", "AptitudeMap"] as const;
export type ReportKind = (typeof ReportKinds)[number];

/** Para quem vai o email: quem envia, o email de contacto da empresa (o cliente) ou emails indicados. */
export const ReportRecipients = ["Me", "Company", "Custom"] as const;
export type ReportRecipient = (typeof ReportRecipients)[number];

export const ReportMaxEmails = 5;
export const ReportMessageMaxLength = 1000;

/** O que o formulário envia: os filtros do relatório e o destino. Os emails vêm num só campo, separados por vírgula, ponto e vírgula ou espaço. */
export interface ReportSendInput extends ExamReportInput {
  readonly report: string;
  readonly recipient: string;
  readonly emails: string;
  readonly message: string;
}

export interface ReportSendRequest extends ExamReportFilter {
  readonly report: ReportKind;
  readonly recipient: ReportRecipient;
  readonly emails?: readonly string[];
  readonly message?: string;
}

/** Para quem o relatório seguiu e quantas linhas levou. */
export interface ReportSent {
  readonly sentTo: readonly string[];
  readonly rows: number;
}

/** Separa e limpa a lista de emails escrita pelo utilizador (sem repetidos, sem diferenciar maiúsculas). */
export function parseEmails(text: string): string[] {
  const seen = new Set<string>();
  const emails: string[] = [];
  for (const email of text.split(/[\s,;]+/)) {
    const key = email.toLowerCase();
    if (email !== "" && !seen.has(key)) {
      seen.add(key);
      emails.push(email);
    }
  }
  return emails;
}

export function validateReportSend(input: ReportSendInput): FieldErrors | null {
  const emails = parseEmails(input.emails);
  const custom = input.recipient === "Custom";
  const errors = new FieldErrorsBuilder()
    .check((ReportKinds as readonly string[]).includes(input.report), "report", "Relatório inválido.")
    .check((ReportRecipients as readonly string[]).includes(input.recipient), "recipient", "Escolha para quem enviar.")
    .check(!custom || emails.length > 0, "emails", "Indique o email que recebe o relatório.")
    .check(!custom || emails.length <= ReportMaxEmails, "emails", `Indique no máximo ${ReportMaxEmails} emails.`)
    .check(!custom || emails.every(isEmail), "emails", "Há um email inválido. Separe vários emails com vírgulas.")
    .check(input.recipient !== "Company" || input.companyId !== "", "companyId", "Escolha a empresa para enviar ao email dela.")
    .check(input.message.length <= ReportMessageMaxLength, "message", `A mensagem tem no máximo ${ReportMessageMaxLength} caracteres.`)
    .build();
  const filters = input.report === "Exams" ? validateExamReport(input) : null;
  const all = { ...errors, ...filters };
  return Object.keys(all).length > 0 ? all : null;
}

/** Envia o relatório por email, com o CSV em anexo, sem o descarregar. */
export function makeSendReport(deps: { reports: ReportRepository }) {
  return async (input: ReportSendInput): Promise<Result<ReportSent>> => {
    const invalid = validateReportSend(input);
    if (invalid) {
      return fail(validationError(invalid));
    }
    const exams = input.report === "Exams";
    return deps.reports.send({
      report: input.report as ReportKind,
      recipient: input.recipient as ReportRecipient,
      companyId: input.companyId || undefined,
      from: exams ? input.from || undefined : undefined,
      to: exams ? input.to || undefined : undefined,
      status: exams ? ((input.status || undefined) as ExamStatus | undefined) : undefined,
      emails: input.recipient === "Custom" ? parseEmails(input.emails) : undefined,
      message: input.message.trim() || undefined,
    });
  };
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
