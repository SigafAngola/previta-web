import { validationError, type FieldErrors } from "../shared/errors";
import type { Page, PageQuery } from "../shared/paging";
import { fail, type Result } from "../shared/result";
import { FieldErrorsBuilder, isEmail } from "../shared/validation";

export type WorkerStatus = "Active" | "Inactive";
export const WorkerStatuses: readonly WorkerStatus[] = ["Active", "Inactive"];
export const WorkerSortFields = ["fullName", "documentNumber", "createdAt"] as const;

export type Gender = "Male" | "Female";
export const Genders: readonly Gender[] = ["Male", "Female"];
export const GenderLabels: Readonly<Record<Gender, string>> = { Male: "Masculino", Female: "Feminino" };
export const isGender = (value: unknown): value is Gender => typeof value === "string" && (Genders as readonly string[]).includes(value);

/** Trabalhador de uma empresa cliente. Conta para o limite da empresa enquanto está activo. */
export interface Worker {
  readonly id: string;
  readonly companyId: string;
  readonly companyName: string;
  readonly fullName: string;
  readonly documentNumber: string | null;
  readonly jobTitle: string | null;
  /** Nulos só em registos antigos, anteriores aos dados pessoais obrigatórios. */
  readonly gender: Gender | null;
  /** Data de nascimento (AAAA-MM-DD). */
  readonly birthDate: string | null;
  readonly address: string | null;
  readonly phone: string | null;
  readonly email: string | null;
  readonly employeeNumber: string | null;
  readonly status: WorkerStatus;
  readonly createdAt: Date;
  readonly version: number;
}

/**
 * Dados editáveis; a empresa escolhe-se só na admissão. Obrigatórios: nome, BI, género, data de nascimento e
 * morada. Opcionais: função, telefone, email e número de colaborador.
 */
export interface WorkerDetails {
  readonly fullName: string;
  readonly documentNumber: string;
  readonly jobTitle: string;
  readonly gender: string;
  readonly birthDate: string;
  readonly address: string;
  readonly phone: string;
  readonly email: string;
  readonly employeeNumber: string;
}

export interface NewWorker extends WorkerDetails {
  readonly companyId: string;
}

// Mesmos limites que a API (Worker).
export const WorkerFullNameMaxLength = 200;
export const WorkerDocumentMaxLength = 30;
export const WorkerJobTitleMaxLength = 120;
export const WorkerAddressMaxLength = 250;
export const WorkerPhoneMaxLength = 30;
export const WorkerEmailMaxLength = 254;
export const WorkerEmployeeNumberMaxLength = 30;
export const WorkerMinimumAge = 14;
export const WorkerMaximumAge = 100;

const PhonePattern = /^[0-9+\-() ]*$/;
const IsoDate = /^\d{4}-\d{2}-\d{2}$/;

/** Idade em anos completos em `today` (AAAA-MM-DD), ou null se a data for inválida. */
export function ageOn(birthDate: string, today: string): number | null {
  if (!IsoDate.test(birthDate) || Number.isNaN(Date.parse(`${birthDate}T00:00:00Z`))) {
    return null;
  }
  const [by, bm, bd] = birthDate.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  return ty - by - (tm < bm || (tm === bm && td < bd) ? 1 : 0);
}

/** "1990-05-17" → "17/05/1990 (36 anos)" — como se mostra a data de nascimento. */
export function describeBirthDate(birthDate: string, today: string = luandaToday()): string {
  const age = ageOn(birthDate, today);
  if (age === null) return birthDate;
  const [y, m, d] = birthDate.split("-");
  return `${d}/${m}/${y} (${age} anos)`;
}

/** Hoje em Luanda (AAAA-MM-DD). */
export const luandaToday = (now: Date = new Date()) => new Date(now.getTime() + 60 * 60 * 1000).toISOString().slice(0, 10);

const optional = (value: string) => value.trim() || null;

/** Sem espaços nas pontas; BI e nº de colaborador em maiúsculas, email em minúsculas (a API guarda-os assim). Opcionais vazios ficam null. */
export function normalizeWorkerDetails(input: WorkerDetails) {
  return {
    fullName: input.fullName.trim(),
    documentNumber: input.documentNumber.trim().toUpperCase(),
    jobTitle: optional(input.jobTitle),
    gender: input.gender,
    birthDate: input.birthDate.trim(),
    address: input.address.trim(),
    phone: optional(input.phone),
    email: optional(input.email)?.toLowerCase() ?? null,
    employeeNumber: optional(input.employeeNumber)?.toUpperCase() ?? null,
  };
}

export function validateWorkerDetails(input: WorkerDetails, today: string = luandaToday()): FieldErrors | null {
  const w = normalizeWorkerDetails(input);
  const age = ageOn(w.birthDate, today);
  const errors = new FieldErrorsBuilder()
    .check(w.fullName.length > 0 && w.fullName.length <= WorkerFullNameMaxLength, "fullName", `O nome é obrigatório e tem no máximo ${WorkerFullNameMaxLength} caracteres.`)
    .check(w.documentNumber.length > 0 && w.documentNumber.length <= WorkerDocumentMaxLength, "documentNumber", `O número do BI é obrigatório e tem no máximo ${WorkerDocumentMaxLength} caracteres.`)
    .check(isGender(w.gender), "gender", "Escolha o género.")
    .check(age !== null && age >= WorkerMinimumAge && age <= WorkerMaximumAge, "birthDate", w.birthDate ? `O colaborador tem de ter entre ${WorkerMinimumAge} e ${WorkerMaximumAge} anos.` : "A data de nascimento é obrigatória.")
    .check(w.address.length > 0 && w.address.length <= WorkerAddressMaxLength, "address", `A morada é obrigatória e tem no máximo ${WorkerAddressMaxLength} caracteres.`)
    .check((w.jobTitle?.length ?? 0) <= WorkerJobTitleMaxLength, "jobTitle", `A função tem no máximo ${WorkerJobTitleMaxLength} caracteres.`)
    .check(!w.phone || (w.phone.length <= WorkerPhoneMaxLength && PhonePattern.test(w.phone)), "phone", "Telefone inválido: só algarismos, espaços, +, - e parênteses.")
    .check(!w.email || (w.email.length <= WorkerEmailMaxLength && isEmail(w.email)), "email", "Indique um email válido.")
    .check((w.employeeNumber?.length ?? 0) <= WorkerEmployeeNumberMaxLength, "employeeNumber", `O número de colaborador tem no máximo ${WorkerEmployeeNumberMaxLength} caracteres.`);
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
  readonly fullName?: string;
  readonly documentNumber?: string;
  readonly employeeNumber?: string;
  readonly jobTitle?: string;
  readonly createdDate?: string;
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
