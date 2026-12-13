import { validationError, type FieldErrors } from "../shared/errors";
import type { Page, PageQuery } from "../shared/paging";
import { fail, type Result } from "../shared/result";
import { FieldErrorsBuilder } from "../shared/validation";

export type CompanyStatus = "Active" | "Inactive";
export const CompanyStatuses: readonly CompanyStatus[] = ["Active", "Inactive"];
export const CompanySortFields = ["name", "taxNumber", "createdAt"] as const;

/** Empresa cliente registada no tenant activo. */
export interface Company {
  readonly id: string;
  readonly name: string;
  readonly taxNumber: string;
  readonly status: CompanyStatus;
  readonly createdAt: Date;
  readonly version: number;
}

export interface NewCompany {
  readonly name: string;
  readonly taxNumber: string;
}

export const CompanyNameMaxLength = 200;

/** Mesmas regras que a API (Company.Create): NIF de 5 a 20 letras ou dígitos, guardado em maiúsculas. */
export function normalizeNewCompany(input: NewCompany): NewCompany {
  return { name: input.name.trim(), taxNumber: input.taxNumber.trim().toUpperCase() };
}

export function validateNewCompany(input: NewCompany): FieldErrors | null {
  const { name, taxNumber } = normalizeNewCompany(input);
  const errors = new FieldErrorsBuilder()
    .check(name.length > 0 && name.length <= CompanyNameMaxLength, "name", `O nome é obrigatório e tem no máximo ${CompanyNameMaxLength} caracteres.`)
    .check(/^[A-Z0-9]{5,20}$/.test(taxNumber), "taxNumber", "O NIF tem de 5 a 20 letras ou dígitos, sem espaços.");
  return errors.hasErrors ? errors.build() : null;
}

export interface CompanyListQuery extends PageQuery {
  readonly status?: CompanyStatus;
}

/** Porta para as empresas do tenant activo. A API limita as empresas ao âmbito da membership. */
export interface CompanyRepository {
  list(query: CompanyListQuery): Promise<Result<Page<Company>>>;
  get(id: string): Promise<Result<Company>>;
  create(company: NewCompany): Promise<Result<Company>>;
}

export function makeListCompanies(deps: { companies: CompanyRepository }) {
  return (query: CompanyListQuery) => deps.companies.list(query);
}

export function makeGetCompany(deps: { companies: CompanyRepository }) {
  return (id: string) => deps.companies.get(id);
}

export function makeCreateCompany(deps: { companies: CompanyRepository }) {
  return async (input: NewCompany): Promise<Result<Company>> => {
    const invalid = validateNewCompany(input);
    return invalid ? fail(validationError(invalid)) : deps.companies.create(normalizeNewCompany(input));
  };
}
