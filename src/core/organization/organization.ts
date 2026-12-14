import { OrganizationNameMaxLength } from "../identity/domain";
import { validationError } from "../shared/errors";
import { fail, type Result } from "../shared/result";
import { validateName } from "../shared/text";

/** A organização activa (tenant). Cada uma é gerida pelos seus administradores (ADR-022). */
export interface Organization {
  readonly id: string;
  readonly name: string;
  readonly code: string;
  readonly status: string;
  readonly createdAt: Date;
  readonly version: number;
}

/** Porta para /organization. `expectedVersion` vai no If-Match (concorrência optimista). */
export interface OrganizationRepository {
  current(): Promise<Result<Organization>>;
  rename(name: string, expectedVersion?: number): Promise<Result<Organization>>;
}

export function makeGetOrganization(deps: { organization: OrganizationRepository }) {
  return () => deps.organization.current();
}

export function makeRenameOrganization(deps: { organization: OrganizationRepository }) {
  return async (name: string, expectedVersion?: number): Promise<Result<Organization>> => {
    const invalid = validateName(name, OrganizationNameMaxLength);
    return invalid ? fail(validationError(invalid)) : deps.organization.rename(name.trim(), expectedVersion);
  };
}
