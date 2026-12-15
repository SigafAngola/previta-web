import { validationError, type FieldErrors } from "../shared/errors";
import type { Page, PageQuery } from "../shared/paging";
import { fail, type Result } from "../shared/result";
import { FieldErrorsBuilder } from "../shared/validation";

/** Motivo do exame de medicina do trabalho. */
export type ExamKind = "Admission" | "Periodic" | "ReturnToWork" | "JobChange" | "Dismissal" | "Occasional";
export const ExamKinds: readonly ExamKind[] = ["Admission", "Periodic", "ReturnToWork", "JobChange", "Dismissal", "Occasional"];
export const ExamKindLabels: Readonly<Record<ExamKind, string>> = {
  Admission: "Admissão",
  Periodic: "Periódico",
  ReturnToWork: "Regresso ao trabalho",
  JobChange: "Mudança de função",
  Dismissal: "Saída",
  Occasional: "Ocasional",
};

export type ExamStatus = "Requested" | "Scheduled" | "Completed" | "Cancelled";
export const ExamStatuses: readonly ExamStatus[] = ["Requested", "Scheduled", "Completed", "Cancelled"];
export const ExamStatusLabels: Readonly<Record<ExamStatus, string>> = {
  Requested: "Pedido",
  Scheduled: "Agendado",
  Completed: "Concluído",
  Cancelled: "Cancelado",
};

/** Resultado da ficha de aptidão. */
export type Aptitude = "Fit" | "FitWithRestrictions" | "TemporarilyUnfit" | "Unfit";
export const Aptitudes: readonly Aptitude[] = ["Fit", "FitWithRestrictions", "TemporarilyUnfit", "Unfit"];
export const AptitudeLabels: Readonly<Record<Aptitude, string>> = {
  Fit: "Apto",
  FitWithRestrictions: "Apto com restrições",
  TemporarilyUnfit: "Inapto temporariamente",
  Unfit: "Inapto",
};

/** Resultado de cada exame complementar. Pending = ainda sem resultado. */
export type ExamItemOutcome = "Pending" | "Normal" | "Altered";
export const RecordableOutcomes: readonly ExamItemOutcome[] = ["Normal", "Altered"];
export const ExamItemOutcomeLabels: Readonly<Record<ExamItemOutcome, string>> = {
  Pending: "Por realizar",
  Normal: "Normal",
  Altered: "Alterado",
};

export const ExamSortFields = ["createdAt", "scheduledFor", "validUntil", "workerName"] as const;

// Mesmos limites que a API (OccupationalExam e ExamItem).
export const ExamMaxItems = 30;
export const ExamResultMaxLength = 2000;
export const ExamClinicalNotesMaxLength = 4000;
export const ExamRestrictionsMaxLength = 1000;
export const ExamRecommendationsMaxLength = 1000;
export const ExamCancellationReasonMaxLength = 500;
export const ExamDocumentMaxBytes = 10 * 1024 * 1024;
export const ExamDocumentTypes = ["application/pdf", "image/png", "image/jpeg"] as const;

/**
 * Exame complementar de um exame (audiometria, hemograma, ...). Sem acesso clínico, `outcome`, `result` e
 * `performedAt` vêm a null: só se sabe se já tem resultado.
 */
export interface ExamItem {
  readonly id: string;
  readonly examTypeId: string;
  readonly name: string;
  readonly hasResult: boolean;
  readonly outcome: ExamItemOutcome | null;
  readonly result: string | null;
  readonly performedAt: Date | null;
}

/**
 * Exame de medicina do trabalho de um trabalhador. A aptidão, as restrições e a validade fazem a ficha de aptidão
 * (vêem-nas todos os que lêem exames); notas clínicas e resultados só com `clinicalAccess`.
 */
export interface Exam {
  readonly id: string;
  readonly workerId: string;
  readonly workerName: string;
  readonly workerDocumentNumber: string | null;
  readonly workerJobTitle: string | null;
  readonly companyId: string;
  readonly companyName: string;
  readonly kind: ExamKind;
  readonly status: ExamStatus;
  readonly scheduledFor: Date | null;
  readonly requestedByName: string | null;
  readonly items: readonly ExamItem[];
  readonly clinicalAccess: boolean;
  readonly clinicalNotes: string | null;
  readonly aptitude: Aptitude | null;
  readonly restrictions: string | null;
  readonly recommendations: string | null;
  /** Data (aaaa-mm-dd) até à qual a aptidão vale. */
  readonly validUntil: string | null;
  readonly examinedByName: string | null;
  readonly completedAt: Date | null;
  readonly cancellationReason: string | null;
  readonly createdAt: Date;
  readonly version: number;
  /** Comprovativo do exame (ficha assinada, relatório), carregado pelo médico. Todos os que vêem o exame o descarregam. */
  readonly document: ExamDocument | null;
  /**
   * Fora da data: concluído com a aptidão vencida, ou marcado para um dia que já passou sem ser concluído.
   * Passou ao histórico, inactivo e só de consulta (a API recusa alterações).
   */
  readonly expired: boolean;
}

export interface ExamDocument {
  readonly fileName: string;
  readonly contentType: string;
  readonly sizeBytes: number;
  readonly uploadedByName: string | null;
  readonly uploadedAt: Date;
}

/** Ficheiro descarregado (comprovativo ou relatório). */
export interface DownloadedFile {
  readonly bytes: Uint8Array;
  readonly contentType: string;
  readonly fileName: string;
}

export interface ExamSummary {
  readonly id: string;
  readonly workerId: string;
  readonly workerName: string;
  readonly companyId: string;
  readonly companyName: string;
  readonly kind: ExamKind;
  readonly status: ExamStatus;
  readonly scheduledFor: Date | null;
  readonly aptitude: Aptitude | null;
  readonly validUntil: string | null;
  readonly completedAt: Date | null;
  readonly createdAt: Date;
  readonly itemCount: number;
  readonly pendingItemCount: number;
  /** Fora da data (histórico): aptidão vencida ou data marcada já passada. */
  readonly expired: boolean;
}

export const isOpen = (exam: Pick<Exam, "status">) => exam.status === "Requested" || exam.status === "Scheduled";

/** Porque é que um exame do histórico está fora da data. */
export function expiredReason(exam: Pick<ExamSummary, "expired" | "status">): string | null {
  if (!exam.expired) {
    return null;
  }
  return exam.status === "Scheduled" ? "Data marcada passou" : "Aptidão vencida";
}

const includes = <T extends string>(values: readonly T[], value: string): value is T => (values as readonly string[]).includes(value);

// ---------- Datas ----------

/** Angola não muda a hora: Luanda está sempre em UTC+1. */
const LuandaOffset = "+01:00";
const localDateTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const localDate = /^\d{4}-\d{2}-\d{2}$/;

/** Valor de um <input type="datetime-local"> (hora de Luanda) para ISO 8601 com fuso, ou null se inválido. */
export function luandaDateTime(value: string): string | null {
  if (!localDateTime.test(value)) {
    return null;
  }
  const iso = `${value}:00${LuandaOffset}`;
  return Number.isNaN(Date.parse(iso)) ? null : iso;
}

/** Inverso de luandaDateTime: Date para o valor de um <input type="datetime-local"> em hora de Luanda. */
export function toLuandaInput(date: Date): string {
  return new Date(date.getTime() + 60 * 60 * 1000).toISOString().slice(0, 16);
}

/** Data de hoje em Luanda (aaaa-mm-dd), mais `days` dias. */
export function luandaDate(now: Date, days = 0): string {
  return new Date(now.getTime() + 60 * 60 * 1000 + days * 86_400_000).toISOString().slice(0, 10);
}

export function isDateOnly(value: string): boolean {
  return localDate.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

// ---------- Pedido ----------

export interface ExamRequestInput {
  readonly workerId: string;
  readonly kind: string;
  /** datetime-local em hora de Luanda; vazio = ainda sem data. */
  readonly scheduledFor: string;
  readonly examTypeIds: readonly string[];
}

export interface ExamRequestPayload {
  readonly workerId: string;
  readonly kind: ExamKind;
  readonly scheduledFor: string | null;
  readonly examTypeIds: readonly string[];
}

export function validateExamRequest(input: ExamRequestInput): FieldErrors | null {
  const ids = new Set(input.examTypeIds);
  const errors = new FieldErrorsBuilder()
    .check(input.workerId.length > 0, "workerId", "Escolha o trabalhador.")
    .check(includes(ExamKinds, input.kind), "kind", "Escolha o motivo do exame.")
    .check(input.scheduledFor === "" || luandaDateTime(input.scheduledFor) !== null, "scheduledFor", "Data e hora inválidas.")
    .check(ids.size > 0, "examTypeIds", "Escolha pelo menos um exame.")
    .check(ids.size <= ExamMaxItems, "examTypeIds", `No máximo ${ExamMaxItems} exames por pedido.`);
  return errors.hasErrors ? errors.build() : null;
}

// ---------- Resultado ----------

export interface ExamResultInput {
  readonly outcome: string;
  readonly result: string;
  /** datetime-local em hora de Luanda; vazio = agora. */
  readonly performedAt: string;
}

export interface ExamResultPayload {
  readonly outcome: ExamItemOutcome;
  readonly result: string | null;
  readonly performedAt: string | null;
}

export function validateExamResult(input: ExamResultInput, now: Date): FieldErrors | null {
  const performed = input.performedAt === "" ? null : luandaDateTime(input.performedAt);
  const errors = new FieldErrorsBuilder()
    .check(includes(RecordableOutcomes, input.outcome), "outcome", "Escolha Normal ou Alterado.")
    .check(input.result.trim().length <= ExamResultMaxLength, "result", `O resultado tem no máximo ${ExamResultMaxLength} caracteres.`)
    .check(input.performedAt === "" || performed !== null, "performedAt", "Data e hora inválidas.")
    .check(performed === null || Date.parse(performed) <= now.getTime() + 5 * 60_000, "performedAt", "A data de realização não pode ser no futuro.");
  return errors.hasErrors ? errors.build() : null;
}

// ---------- Conclusão (ficha de aptidão) ----------

export interface ExamCompletionInput {
  readonly aptitude: string;
  readonly clinicalNotes: string;
  readonly restrictions: string;
  readonly recommendations: string;
  /** aaaa-mm-dd; vazio = sem validade (inapto, ou exame de saída). */
  readonly validUntil: string;
}

export interface ExamCompletionPayload {
  readonly aptitude: Aptitude;
  readonly clinicalNotes: string | null;
  readonly restrictions: string | null;
  readonly recommendations: string | null;
  readonly validUntil: string | null;
}

/** Mesmas regras que OccupationalExam.Complete na API. `today` é a data de hoje (aaaa-mm-dd). */
export function validateExamCompletion(input: ExamCompletionInput, kind: ExamKind, today: string): FieldErrors | null {
  const fit = input.aptitude === "Fit" || input.aptitude === "FitWithRestrictions";
  const validUntil = input.validUntil.trim();
  const errors = new FieldErrorsBuilder()
    .check(includes(Aptitudes, input.aptitude), "aptitude", "Escolha a aptidão.")
    .check(input.clinicalNotes.trim().length <= ExamClinicalNotesMaxLength, "clinicalNotes", `No máximo ${ExamClinicalNotesMaxLength} caracteres.`)
    .check(input.restrictions.trim().length <= ExamRestrictionsMaxLength, "restrictions", `No máximo ${ExamRestrictionsMaxLength} caracteres.`)
    .check(input.recommendations.trim().length <= ExamRecommendationsMaxLength, "recommendations", `No máximo ${ExamRecommendationsMaxLength} caracteres.`)
    .check(input.aptitude !== "FitWithRestrictions" || input.restrictions.trim().length > 0, "restrictions", "Indique as restrições.")
    .check(validUntil === "" || isDateOnly(validUntil), "validUntil", "Data inválida.")
    .check(!(fit && kind !== "Dismissal") || validUntil !== "", "validUntil", "Indique até quando vale a aptidão.")
    .check(validUntil === "" || !isDateOnly(validUntil) || validUntil > today, "validUntil", "A validade tem de ser uma data futura.");
  return errors.hasErrors ? errors.build() : null;
}

const optional = (value: string) => value.trim() || null;

// ---------- Listagem e porta ----------

/**
 * Separa os exames actuais do histórico. Expired: fora da data, ou seja concluídos com a validade já passada ou
 * marcados para um dia que já passou (inactivos, só de consulta); Current: todos os outros. Sem valor: todos.
 */
export type ExamValidity = "Current" | "Expired";

export interface ExamListQuery extends PageQuery {
  readonly validity?: ExamValidity;
  readonly status?: ExamStatus;
  readonly kind?: ExamKind;
  readonly aptitude?: Aptitude;
  readonly companyId?: string;
  readonly workerId?: string;
  /** aaaa-mm-dd: último exame concluído de cada trabalhador cuja aptidão acaba até esta data. */
  readonly expiringBefore?: string;
}

/**
 * Porta para /clinical/exams. A API limita os exames ao âmbito de empresas da membership (fora dele: 404)
 * e só devolve dados de saúde a quem tem clinical.records.read. `expectedVersion` vai no If-Match.
 */
export interface ExamRepository {
  list(query: ExamListQuery): Promise<Result<Page<ExamSummary>>>;
  get(id: string): Promise<Result<Exam>>;
  request(input: ExamRequestPayload): Promise<Result<Exam>>;
  schedule(id: string, scheduledFor: string, expectedVersion?: number): Promise<Result<Exam>>;
  addItem(id: string, examTypeId: string, expectedVersion?: number): Promise<Result<Exam>>;
  removeItem(id: string, itemId: string, expectedVersion?: number): Promise<Result<Exam>>;
  recordResult(id: string, itemId: string, input: ExamResultPayload, expectedVersion?: number): Promise<Result<Exam>>;
  complete(id: string, input: ExamCompletionPayload, expectedVersion?: number): Promise<Result<Exam>>;
  cancel(id: string, reason: string, expectedVersion?: number): Promise<Result<Exam>>;
  uploadDocument(id: string, file: File): Promise<Result<ExamDocument>>;
  getDocument(id: string): Promise<Result<DownloadedFile>>;
}

type Deps = { exams: ExamRepository };
const invalidWith = (errors: FieldErrors) => fail(validationError(errors));

export function makeListExams(deps: Deps) {
  return (query: ExamListQuery) => deps.exams.list(query);
}

export function makeGetExam(deps: Deps) {
  return (id: string) => deps.exams.get(id);
}

export function makeRequestExam(deps: Deps) {
  return async (input: ExamRequestInput): Promise<Result<Exam>> => {
    const invalid = validateExamRequest(input);
    if (invalid) {
      return invalidWith(invalid);
    }
    return deps.exams.request({
      workerId: input.workerId,
      kind: input.kind as ExamKind,
      scheduledFor: input.scheduledFor === "" ? null : luandaDateTime(input.scheduledFor),
      examTypeIds: [...new Set(input.examTypeIds)],
    });
  };
}

export function makeScheduleExam(deps: Deps) {
  return async (id: string, scheduledFor: string, expectedVersion?: number): Promise<Result<Exam>> => {
    const when = luandaDateTime(scheduledFor);
    return when ? deps.exams.schedule(id, when, expectedVersion) : invalidWith({ scheduledFor: ["Indique a data e a hora."] });
  };
}

export function makeAddExamItem(deps: Deps) {
  return async (id: string, examTypeId: string, expectedVersion?: number): Promise<Result<Exam>> =>
    examTypeId ? deps.exams.addItem(id, examTypeId, expectedVersion) : invalidWith({ examTypeId: ["Escolha o exame a acrescentar."] });
}

export function makeRemoveExamItem(deps: Deps) {
  return (id: string, itemId: string, expectedVersion?: number) => deps.exams.removeItem(id, itemId, expectedVersion);
}

export function makeRecordExamResult(deps: Deps & { now: () => Date }) {
  return async (id: string, itemId: string, input: ExamResultInput, expectedVersion?: number): Promise<Result<Exam>> => {
    const invalid = validateExamResult(input, deps.now());
    if (invalid) {
      return invalidWith(invalid);
    }
    const payload: ExamResultPayload = {
      outcome: input.outcome as ExamItemOutcome,
      result: optional(input.result),
      performedAt: input.performedAt === "" ? null : luandaDateTime(input.performedAt),
    };
    return deps.exams.recordResult(id, itemId, payload, expectedVersion);
  };
}

export function makeCompleteExam(deps: Deps & { now: () => Date }) {
  return async (id: string, kind: ExamKind, input: ExamCompletionInput, expectedVersion?: number): Promise<Result<Exam>> => {
    const invalid = validateExamCompletion(input, kind, luandaDate(deps.now()));
    if (invalid) {
      return invalidWith(invalid);
    }
    const unfit = input.aptitude === "Unfit";
    return deps.exams.complete(
      id,
      {
        aptitude: input.aptitude as Aptitude,
        clinicalNotes: optional(input.clinicalNotes),
        restrictions: optional(input.restrictions),
        recommendations: optional(input.recommendations),
        validUntil: unfit ? null : optional(input.validUntil),
      },
      expectedVersion,
    );
  };
}

export function makeCancelExam(deps: Deps) {
  return async (id: string, reason: string, expectedVersion?: number): Promise<Result<Exam>> => {
    const text = reason.trim();
    return text.length > 0 && text.length <= ExamCancellationReasonMaxLength
      ? deps.exams.cancel(id, text, expectedVersion)
      : invalidWith({ reason: [`Indique o motivo (até ${ExamCancellationReasonMaxLength} caracteres).`] });
  };
}

/** Situação da aptidão de um exame concluído, em relação a hoje (aaaa-mm-dd). */
export type ValidityState = "valid" | "expiring" | "expired" | "none";

export function validityState(validUntil: string | null, today: string, warningDays = 30): ValidityState {
  if (!validUntil) {
    return "none";
  }
  // A aptidão vale até ao fim do dia indicado.
  if (validUntil < today) {
    return "expired";
  }
  const limit = new Date(Date.parse(`${today}T00:00:00Z`) + warningDays * 86_400_000).toISOString().slice(0, 10);
  return validUntil <= limit ? "expiring" : "valid";
}

// ---------- Comprovativo ----------

/** Mesmas regras que ExamDocument na API (o tipo real é confirmado pelo conteúdo, lá). */
export function validateExamDocument(file: { readonly size: number; readonly type: string; readonly name: string } | null): FieldErrors | null {
  if (!file || file.size === 0) {
    return { file: ["Escolha o ficheiro do comprovativo do exame."] };
  }
  const byName = /\.(pdf|png|jpe?g)$/i.test(file.name);
  const errors = new FieldErrorsBuilder()
    .check(file.size <= ExamDocumentMaxBytes, "file", "O comprovativo tem no máximo 10 MB.")
    .check((ExamDocumentTypes as readonly string[]).includes(file.type) || byName, "file", "O comprovativo tem de ser PDF, PNG ou JPEG.");
  return errors.hasErrors ? errors.build() : null;
}

export function makeUploadExamDocument(deps: Deps) {
  return async (id: string, file: File | null): Promise<Result<ExamDocument>> => {
    const invalid = validateExamDocument(file);
    return invalid || !file ? invalidWith(invalid ?? { file: ["Escolha o ficheiro."] }) : deps.exams.uploadDocument(id, file);
  };
}

export function makeGetExamDocument(deps: Deps) {
  return (id: string) => deps.exams.getDocument(id);
}

/** Tamanho legível (1,2 MB, 350 KB). */
export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
