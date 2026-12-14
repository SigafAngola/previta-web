import { validationError, type FieldErrors } from "../shared/errors";
import type { Page, PageQuery } from "../shared/paging";
import { fail, type Result } from "../shared/result";
import { FieldErrorsBuilder } from "../shared/validation";

export type WorkerStatus = "Active" | "Inactive";
export const WorkerStatuses: readonly WorkerStatus[] = ["Active", "Inactive"];
export const WorkerSortFields = ["fullName", "documentNumber", "createdAt"] as const;

/** Trabalhador de uma empresa cliente. Conta para o limite da empresa enquanto está activo. */
export interface Worker {
  readonly id: string;
  readonly companyId: string;
  readonly companyName: string;
  readonly fullName: string;
  readonly documentNumber: string | null;
  readonly jobTitle: string | null;
  readonly status: WorkerStatus;
  readonly createdAt: Date;
  readonly version: number;
}

/** Dados editáveis; a empresa escolhe-se só na admissão. */
export interface WorkerDetails {
  readonly fullName: string;
  readonly documentNumber: string;
  readonly jobTitle: string;
}

export interface NewWorker extends WorkerDetails {
  readonly companyId: string;
}

// Mesmos limites que a API (Worker).
export const WorkerFullNameMaxLength = 200;
export const WorkerDocumentMaxLength = 30;
export const WorkerJobTitleMaxLength = 120;

/** Sem espaços nas pontas; documento em maiúsculas (a API guarda-o assim). Campos opcionais vazios ficam null. */
export function normalizeWorkerDetails(input: WorkerDetails) {
  const documentNumber = input.documentNumber.trim().toUpperCase();
  const jobTitle = input.jobTitle.trim();
  return { fullName: input.fullName.trim(), documentNumber: documentNumber || null, jobTitle: jobTitle || null };
}

export function validateWorkerDetails(input: WorkerDetails): FieldErrors | null {
  const { fullName, documentNumber, jobTitle } = normalizeWorkerDetails(input);
  const errors = new FieldErrorsBuilder()
    .check(fullName.length > 0 && fullName.length <= WorkerFullNameMaxLength, "fullName", `O nome é obrigatório e tem no máximo ${WorkerFullNameMaxLength} caracteres.`)
    .check((documentNumber?.length ?? 0) <= WorkerDocumentMaxLength, "documentNumber", `O documento tem no máximo ${WorkerDocumentMaxLength} caracteres.`)
    .check((jobTitle?.length ?? 0) <= WorkerJobTitleMaxLength, "jobTitle", `A função tem no máximo ${WorkerJobTitleMaxLength} caracteres.`);
  return errors.hasErrors ? errors.build() : null;
}

export function validateNewWorker(input: NewWorker): FieldErrors | null {
  const errors = { ...validateWorkerDetails(input) };
  if (!input.companyId) {
    errors.companyId = ["Escolha a empresa."];
  }
  return Object.keys(errors).length > 0 ? errors : null;
}

export interface WorkerListQuery extends PageQuery {
  readonly status?: WorkerStatus;
  readonly companyId?: string;
}

export type WorkerPayload = ReturnType<typeof normalizeWorkerDetails>;

/**
 * Porta para /workers. A API limita os trabalhadores ao âmbito de empresas da membership e recusa admissões
 * acima do limite da empresa (ORG.COMPANY.WORKER_LIMIT_REACHED). `expectedVersion` vai no If-Match.
 */
export interface WorkerRepository {
  list(query: WorkerListQuery): Promise<Result<Page<Worker>>>;
  get(id: string): Promise<Result<Worker>>;
  create(companyId: string, worker: WorkerPayload): Promise<Result<Worker>>;
  update(id: string, worker: WorkerPayload, expectedVersion?: number): Promise<Result<Worker>>;
  deactivate(id: string, expectedVersion?: number): Promise<Result<Worker>>;
  activate(id: string, expectedVersion?: number): Promise<Result<Worker>>;
}

export function makeListWorkers(deps: { workers: WorkerRepository }) {
  return (query: WorkerListQuery) => deps.workers.list(query);
}

export function makeGetWorker(deps: { workers: WorkerRepository }) {
  return (id: string) => deps.workers.get(id);
}

export function makeCreateWorker(deps: { workers: WorkerRepository }) {
  return async (input: NewWorker): Promise<Result<Worker>> => {
    const invalid = validateNewWorker(input);
    return invalid ? fail(validationError(invalid)) : deps.workers.create(input.companyId, normalizeWorkerDetails(input));
  };
}

export function makeUpdateWorker(deps: { workers: WorkerRepository }) {
  return async (id: string, input: WorkerDetails, expectedVersion?: number): Promise<Result<Worker>> => {
    const invalid = validateWorkerDetails(input);
    return invalid ? fail(validationError(invalid)) : deps.workers.update(id, normalizeWorkerDetails(input), expectedVersion);
  };
}

/** Desactivar liberta uma vaga no limite da empresa; reactivar volta a ocupá-la. */
export function makeSetWorkerActive(deps: { workers: WorkerRepository }) {
  return (id: string, active: boolean, expectedVersion?: number): Promise<Result<Worker>> =>
    active ? deps.workers.activate(id, expectedVersion) : deps.workers.deactivate(id, expectedVersion);
}
