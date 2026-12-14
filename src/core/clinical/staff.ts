import { fail, type Result } from "../shared/result";
import type { Page, PageQuery } from "../shared/paging";
import { validationError, type FieldErrors } from "../shared/errors";
import { FieldErrorsBuilder, isEmail } from "../shared/validation";
import { DisplayNameMaxLength, MinPasswordLength } from "../identity/domain";

/**
 * Corpo clínico (/api/v1/clinical/staff): médicos, enfermeiros e técnicos de laboratório da organização, com a
 * cédula profissional. Todos pedem, agendam e realizam exames; só o médico emite a ficha de aptidão.
 */
export type ClinicalRole = "OCCUPATIONAL_DOCTOR" | "NURSE" | "LABORATORY_TECHNICIAN";

export const ClinicalStaffRoles: readonly ClinicalRole[] = ["OCCUPATIONAL_DOCTOR", "NURSE", "LABORATORY_TECHNICIAN"];

export const ClinicalRoleLabels: Readonly<Record<ClinicalRole, string>> = {
  OCCUPATIONAL_DOCTOR: "Médico do trabalho",
  NURSE: "Enfermeiro",
  LABORATORY_TECHNICIAN: "Técnico de laboratório",
};

/** Onde cada profissional está inscrito: indica ao administrador que número pedir. */
export const LicenseHints: Readonly<Record<ClinicalRole, string>> = {
  OCCUPATIONAL_DOCTOR: "Nº de inscrição na Ordem dos Médicos de Angola (ex.: OMA-2041).",
  NURSE: "Nº de inscrição na Ordem dos Enfermeiros de Angola.",
  LABORATORY_TECHNICIAN: "Nº da carteira profissional de técnico de diagnóstico e terapêutica.",
};

export const LicenseMaxLength = 40;
export const SpecialtyMaxLength = 120;
export const PhoneMaxLength = 30;

export const ClinicalStaffSortFields = ["displayName", "createdAt", "examsCompleted"] as const;
export const ClinicalStaffStatuses = ["Active", "Revoked"] as const;
export type ClinicalStaffStatus = (typeof ClinicalStaffStatuses)[number];

export interface ClinicalProfessional {
  readonly userId: string;
  readonly membershipId: string;
  readonly displayName: string;
  readonly email: string;
  readonly role: ClinicalRole;
  readonly roles: readonly string[];
  readonly status: string;
  readonly licenseNumber: string | null;
  readonly specialty: string | null;
  readonly phone: string | null;
  /** Já tem cédula registada. */
  readonly registered: boolean;
  /** Exames concluídos (fichas de aptidão emitidas). */
  readonly examsCompleted: number;
  readonly joinedAt: Date;
}

export interface ClinicalStaffQuery extends PageQuery {
  readonly role?: ClinicalRole;
  readonly status?: ClinicalStaffStatus;
  readonly registered?: boolean;
}

/** Dados profissionais: cédula, especialidade e telefone. */
export interface ProfessionalProfile {
  readonly licenseNumber: string;
  readonly specialty: string;
  readonly phone: string;
}

export interface NewClinicalProfessional extends ProfessionalProfile {
  readonly displayName: string;
  readonly email: string;
  readonly initialPassword: string;
  readonly role: string;
}

export interface ClinicalStaffRepository {
  list(query: ClinicalStaffQuery): Promise<Result<Page<ClinicalProfessional>>>;
  get(userId: string): Promise<Result<ClinicalProfessional>>;
  register(input: NewClinicalProfessional): Promise<Result<ClinicalProfessional>>;
  updateProfile(userId: string, profile: ProfessionalProfile): Promise<Result<ClinicalProfessional>>;
}

export const isClinicalStaffRole = (value: unknown): value is ClinicalRole =>
  typeof value === "string" && (ClinicalStaffRoles as readonly string[]).includes(value);

const PhonePattern = /^[0-9+\-() ]*$/;

function checkProfile(errors: FieldErrorsBuilder, profile: ProfessionalProfile): FieldErrorsBuilder {
  const license = profile.licenseNumber.trim();
  const phone = profile.phone.trim();
  return errors
    .check(license.length > 0 && license.length <= LicenseMaxLength, "licenseNumber", `A cédula profissional é obrigatória e tem no máximo ${LicenseMaxLength} caracteres.`)
    .check(profile.specialty.trim().length <= SpecialtyMaxLength, "specialty", `A especialidade tem no máximo ${SpecialtyMaxLength} caracteres.`)
    .check(phone.length <= PhoneMaxLength && PhonePattern.test(phone), "phone", "Telefone inválido: só algarismos, espaços, +, - e parênteses.");
}

export function validateProfessionalProfile(profile: ProfessionalProfile): FieldErrors | null {
  const errors = checkProfile(new FieldErrorsBuilder(), profile);
  return errors.hasErrors ? errors.build() : null;
}

export function validateNewClinicalProfessional(input: NewClinicalProfessional): FieldErrors | null {
  const name = input.displayName.trim();
  const errors = checkProfile(new FieldErrorsBuilder(), input)
    .check(name.length > 0 && name.length <= DisplayNameMaxLength, "displayName", `O nome é obrigatório e tem no máximo ${DisplayNameMaxLength} caracteres.`)
    .check(isEmail(input.email.trim()), "email", "Indique um email válido.")
    .check(input.initialPassword.length >= MinPasswordLength, "initialPassword", `A palavra-passe inicial tem pelo menos ${MinPasswordLength} caracteres.`)
    .check(isClinicalStaffRole(input.role), "role", "Escolha médico, enfermeiro ou técnico de laboratório.");
  return errors.hasErrors ? errors.build() : null;
}

const trimProfile = <T extends ProfessionalProfile>(input: T): T => ({
  ...input,
  licenseNumber: input.licenseNumber.trim().toUpperCase(),
  specialty: input.specialty.trim(),
  phone: input.phone.trim(),
});

export function makeListClinicalStaff(deps: { staff: ClinicalStaffRepository }) {
  return (query: ClinicalStaffQuery) => deps.staff.list(query);
}

export function makeGetClinicalProfessional(deps: { staff: ClinicalStaffRepository }) {
  return (userId: string) => deps.staff.get(userId);
}

export function makeRegisterClinicalProfessional(deps: { staff: ClinicalStaffRepository }) {
  return async (input: NewClinicalProfessional): Promise<Result<ClinicalProfessional>> => {
    const invalid = validateNewClinicalProfessional(input);
    if (invalid) {
      return fail(validationError(invalid));
    }
    return deps.staff.register(trimProfile({ ...input, email: input.email.trim(), displayName: input.displayName.trim() }));
  };
}

export function makeUpdateProfessionalProfile(deps: { staff: ClinicalStaffRepository }) {
  return async (userId: string, profile: ProfessionalProfile): Promise<Result<ClinicalProfessional>> => {
    const invalid = validateProfessionalProfile(profile);
    return invalid ? fail(validationError(invalid)) : deps.staff.updateProfile(userId, trimProfile(profile));
  };
}
