import { validationError, type FieldErrors } from "../shared/errors";
import type { Page, PageQuery } from "../shared/paging";
import { fail, ok, type Result } from "../shared/result";
import { validateName } from "../shared/text";
import { FieldErrorsBuilder } from "../shared/validation";

export type CompanyStatus = "Active" | "Inactive";
export const CompanyStatuses: readonly CompanyStatus[] = ["Active", "Inactive"];
export const CompanySortFields = ["name", "taxNumber", "createdAt"] as const;

/** Empresa cliente registada no tenant activo. */
export interface Company {
  readonly id: string;
  readonly name: string;
  readonly taxNumber: string;
  readonly email: string;
  readonly phone: string;
  readonly address: string;
  readonly contactName: string;
  /** true quando a empresa tem logótipo (servido por /empresas/[id]/logo). */
  readonly hasLogo: boolean;
  /** Colaboradores contratados na adesão em vigor; null sem adesão. */
  readonly employeeLimit: number | null;
  readonly status: CompanyStatus;
  /** Máximo de trabalhadores activos definido pelo administrador; null = sem limite. */
  readonly maxWorkers: number | null;
  readonly activeWorkers: number;
  readonly createdAt: Date;
  readonly version: number;
}

/** Mesmo máximo que a API (Company.MaxWorkerLimit). */
export const MaxWorkerLimit = 1_000_000;

/** Vagas por preencher; null quando não há limite. */
export function freeWorkerSlots(company: Pick<Company, "maxWorkers" | "activeWorkers">): number | null {
  return company.maxWorkers === null ? null : Math.max(company.maxWorkers - company.activeWorkers, 0);
}

/**
 * Lê o limite escrito num formulário: vazio = sem limite; senão um inteiro de 0 a MaxWorkerLimit,
 * nunca abaixo dos trabalhadores activos (a API recusaria com ORG.COMPANY.WORKER_LIMIT_BELOW_ACTIVE).
 */
export function parseWorkerLimit(raw: string, activeWorkers: number): Result<number | null> {
  const value = raw.trim();
  if (value === "") {
    return ok(null);
  }
  const limit = /^\d+$/.test(value) ? Number(value) : Number.NaN;
  if (!Number.isSafeInteger(limit) || limit > MaxWorkerLimit) {
    return fail(validationError({ maxWorkers: [`Indique um número inteiro de 0 a ${MaxWorkerLimit.toLocaleString("pt-PT")}, ou deixe vazio para sem limite.`] }));
  }
  if (limit < activeWorkers) {
    return fail(validationError({ maxWorkers: [`A empresa já tem ${activeWorkers} trabalhadores activos: o limite não pode ser inferior.`] }));
  }
  return ok(limit);
}

export interface NewCompany {
  readonly name: string;
  readonly taxNumber: string;
  readonly email: string;
  readonly phone: string;
  readonly address: string;
  readonly contactName: string;
  /** Número de colaboradores contratado (limite da adesão); depois só a equipa PREVITA o aumenta. */
  readonly employeeLimit: string;
  /** Logótipo obrigatório: PNG, JPEG ou WebP até 1 MB. */
  readonly logo: Blob | null;
}

export const CompanyNameMaxLength = 200;
export const CompanyPhoneMaxLength = 30;
export const CompanyAddressMaxLength = 300;
export const CompanyContactNameMaxLength = 150;
export const CompanyLogoMaxBytes = 1024 * 1024;
/** Mesmo máximo que a API (Subscription.MaxEmployeeLimit). */
export const MaxEmployeeLimit = 1_000_000;
export const CompanyLogoTypes = ["image/png", "image/jpeg", "image/webp"] as const;

/** Mesmas regras que a API (Company.Register): NIF de 5 a 20 letras ou dígitos, guardado em maiúsculas. */
export function normalizeNewCompany(input: NewCompany): NewCompany {
  return {
    ...input,
    name: input.name.trim(),
    taxNumber: input.taxNumber.trim().toUpperCase(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    address: input.address.trim(),
    contactName: input.contactName.trim(),
    employeeLimit: input.employeeLimit.trim(),
  };
}

export function validateNewCompany(input: NewCompany): FieldErrors | null {
  const c = normalizeNewCompany(input);
  const limit = /^\d+$/.test(c.employeeLimit) ? Number(c.employeeLimit) : Number.NaN;
  const logo = c.logo && c.logo.size > 0 ? c.logo : null;
  const errors = new FieldErrorsBuilder()
    .check(c.name.length > 0 && c.name.length <= CompanyNameMaxLength, "name", `O nome é obrigatório e tem no máximo ${CompanyNameMaxLength} caracteres.`)
    .check(/^[A-Z0-9]{5,20}$/.test(c.taxNumber), "taxNumber", "O NIF tem de 5 a 20 letras ou dígitos, sem espaços.")
    .check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email) && c.email.length <= 254, "email", "Indique um email válido: recebe o email de boas-vindas.")
    .check(c.phone.length > 0 && c.phone.length <= CompanyPhoneMaxLength, "phone", `O telefone é obrigatório e tem no máximo ${CompanyPhoneMaxLength} caracteres.`)
    .check(c.address.length <= CompanyAddressMaxLength, "address", `A morada tem no máximo ${CompanyAddressMaxLength} caracteres.`)
    .check(c.contactName.length <= CompanyContactNameMaxLength, "contactName", `O responsável tem no máximo ${CompanyContactNameMaxLength} caracteres.`)
    .check(Number.isSafeInteger(limit) && limit >= 1 && limit <= MaxEmployeeLimit, "employeeLimit", `Indique o número de colaboradores contratados (1 a ${MaxEmployeeLimit.toLocaleString("pt-PT")}).`)
    .check(logo !== null, "logo", "O logótipo da empresa é obrigatório.")
    .check(logo === null || logo.size <= CompanyLogoMaxBytes, "logo", "O logótipo tem no máximo 1 MB.")
    .check(logo === null || logo.type === "" || (CompanyLogoTypes as readonly string[]).includes(logo.type), "logo", "O logótipo tem de ser PNG, JPEG ou WebP.");
  return errors.hasErrors ? errors.build() : null;
}

/** Adesão anual da empresa: valores e limite em vigor (contratados + acréscimos). */
export interface CompanySubscription {
  readonly status: string;
  /** Limite em vigor hoje (contratados + acréscimos válidos). */
  readonly employeeLimit: number;
  /** Colaboradores contratados no início da adesão. */
  readonly baseEmployeeLimit: number;
  readonly periodStart: string;
  readonly periodEnd: string;
  readonly annualAdhesionFee: number;
  readonly pricePerEmployee: number;
  readonly totalAmount: number;
  readonly outstandingAmount: number;
  readonly currency: string;
}

/** Ficheiro do logótipo, tal como a API o devolve. */
export interface CompanyLogoFile {
  readonly bytes: Uint8Array;
  readonly contentType: string;
}

export interface CompanyListQuery extends PageQuery {
  readonly status?: CompanyStatus;
}

/**
 * Porta para as empresas do tenant activo. A API limita as empresas ao âmbito da membership.
 * `expectedVersion` vai no If-Match (concorrência optimista).
 */
export interface CompanyRepository {
  list(query: CompanyListQuery): Promise<Result<Page<Company>>>;
  get(id: string): Promise<Result<Company>>;
  create(company: NewCompany): Promise<Result<Company>>;
  rename(id: string, name: string, expectedVersion?: number): Promise<Result<Company>>;
  deactivate(id: string, expectedVersion?: number): Promise<Result<Company>>;
  activate(id: string, expectedVersion?: number): Promise<Result<Company>>;
  setWorkerLimit(id: string, maxWorkers: number | null, expectedVersion?: number): Promise<Result<Company>>;
  getLogo(id: string): Promise<Result<CompanyLogoFile>>;
  getSubscription(id: string): Promise<Result<CompanySubscription>>;
}

export function makeListCompanies(deps: { companies: CompanyRepository }) {
  return (query: CompanyListQuery) => deps.companies.list(query);
}

export function makeGetCompany(deps: { companies: CompanyRepository }) {
  return (id: string) => deps.companies.get(id);
}

export function makeGetCompanyLogo(deps: { companies: CompanyRepository }) {
  return (id: string) => deps.companies.getLogo(id);
}

/** Adesão da empresa (só quem gere empresas; a API decide). */
export function makeGetCompanySubscription(deps: { companies: CompanyRepository }) {
  return (id: string) => deps.companies.getSubscription(id);
}

export function makeCreateCompany(deps: { companies: CompanyRepository }) {
  return async (input: NewCompany): Promise<Result<Company>> => {
    const invalid = validateNewCompany(input);
    return invalid ? fail(validationError(invalid)) : deps.companies.create(normalizeNewCompany(input));
  };
}

/** Muda o nome. O NIF identifica a empresa e não muda. */
export function makeRenameCompany(deps: { companies: CompanyRepository }) {
  return async (id: string, name: string, expectedVersion?: number): Promise<Result<Company>> => {
    const invalid = validateName(name, CompanyNameMaxLength);
    return invalid ? fail(validationError(invalid)) : deps.companies.rename(id, name.trim(), expectedVersion);
  };
}

/** Desactiva (deixa de ser cliente; o histórico mantém-se) ou reactiva uma empresa. */
export function makeSetCompanyActive(deps: { companies: CompanyRepository }) {
  return (id: string, active: boolean, expectedVersion?: number): Promise<Result<Company>> =>
    active ? deps.companies.activate(id, expectedVersion) : deps.companies.deactivate(id, expectedVersion);
}

/** Define o máximo de trabalhadores activos (só administradores; a API decide). */
export function makeSetWorkerLimit(deps: { companies: CompanyRepository }) {
  return async (id: string, raw: string, activeWorkers: number, expectedVersion?: number): Promise<Result<Company>> => {
    const limit = parseWorkerLimit(raw, activeWorkers);
    return limit.ok ? deps.companies.setWorkerLimit(id, limit.value, expectedVersion) : limit;
  };
}
