import type { Member, NewMember } from "../identity/domain";
import { validateNewMember } from "../identity/domain";
import { validationError, type FieldErrors } from "../shared/errors";
import { fail, type Result } from "../shared/result";
import { FieldErrorsBuilder } from "../shared/validation";

/** Organização contratante (tenant). Só a equipa da plataforma a gere. */
export interface Tenant {
  readonly id: string;
  readonly name: string;
  readonly code: string;
  readonly status: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly version: number;
}

export interface NewTenant {
  readonly name: string;
  readonly code: string;
}

export const TenantNameMaxLength = 200;
// Mesma regra que a API (TenantCode): 3 a 63 caracteres, minúsculas, dígitos e hífen, sem hífen nas pontas.
const tenantCodePattern = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

export function normalizeNewTenant(input: NewTenant): NewTenant {
  return { name: input.name.trim(), code: input.code.trim().toLowerCase() };
}

export function validateNewTenant(input: NewTenant): FieldErrors | null {
  const { name, code } = normalizeNewTenant(input);
  const errors = new FieldErrorsBuilder()
    .check(name.length > 0 && name.length <= TenantNameMaxLength, "name", `O nome é obrigatório e tem no máximo ${TenantNameMaxLength} caracteres.`)
    .check(
      code.length >= 3 && code.length <= 63 && tenantCodePattern.test(code),
      "code",
      "O código tem de 3 a 63 caracteres: letras minúsculas, dígitos e hífen, sem hífen no início ou no fim.",
    );
  return errors.hasErrors ? errors.build() : null;
}

/** Porta para os tenants. A API ainda não tem listagem: só criar, obter por id e adicionar membros. */
export interface TenantRepository {
  create(tenant: NewTenant): Promise<Result<Tenant>>;
  get(id: string): Promise<Result<Tenant>>;
  addMember(tenantId: string, member: NewMember): Promise<Result<Member>>;
}

export function makeCreateTenant(deps: { tenants: TenantRepository }) {
  return async (input: NewTenant): Promise<Result<Tenant>> => {
    const invalid = validateNewTenant(input);
    return invalid ? fail(validationError(invalid)) : deps.tenants.create(normalizeNewTenant(input));
  };
}

export function makeGetTenant(deps: { tenants: TenantRepository }) {
  return (id: string) => deps.tenants.get(id);
}

/** Adiciona um membro a um tenant, por exemplo o primeiro TENANT_ADMIN. */
export function makeAddTenantMember(deps: { tenants: TenantRepository }) {
  return async (tenantId: string, input: NewMember): Promise<Result<Member>> => {
    const invalid = validateNewMember(input);
    return invalid
      ? fail(validationError(invalid))
      : deps.tenants.addMember(tenantId, { ...input, email: input.email.trim(), displayName: input.displayName.trim() });
  };
}
