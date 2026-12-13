/**
 * Códigos de permissão e papéis da API (src/Previta.Domain/Identity/Permissions.cs e Roles.cs).
 * O frontend usa-os só para mostrar ou esconder acções; quem decide é sempre a API.
 */
export const Permissions = {
  PlatformTenantsManage: "platform.tenants.manage",
  MembersRead: "identity.members.read",
  MembersManage: "identity.members.manage",
  CompaniesRead: "org.companies.read",
  CompaniesManage: "org.companies.manage",
} as const;

export type Permission = (typeof Permissions)[keyof typeof Permissions];

/** Papéis atribuíveis numa membership de tenant, com o nome mostrado ao utilizador. */
export const TenantRoles = {
  TENANT_ADMIN: "Administrador da organização",
  COMPANY_ADMIN: "Administrador de empresa",
  HR_MANAGER: "Gestor de recursos humanos",
  OCCUPATIONAL_DOCTOR: "Médico do trabalho",
  NURSE: "Enfermeiro",
  OCCUPATIONAL_TECHNICIAN: "Técnico de segurança no trabalho",
  RECEPTIONIST: "Rececionista",
  LABORATORY_TECHNICIAN: "Técnico de laboratório",
  EMPLOYEE: "Trabalhador",
  AUDITOR: "Auditor",
} as const;

export type TenantRole = keyof typeof TenantRoles;

export const PlatformRoles = {
  PLATFORM_SUPER_ADMIN: "Administrador da plataforma",
  PLATFORM_SUPPORT: "Suporte da plataforma",
} as const;

export function isTenantRole(value: string): value is TenantRole {
  return Object.hasOwn(TenantRoles, value);
}

export function roleLabel(role: string): string {
  return (TenantRoles as Record<string, string>)[role] ?? (PlatformRoles as Record<string, string>)[role] ?? role;
}
