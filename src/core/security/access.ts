/**
 * Códigos de permissão e papéis da API (src/Previta.Domain/Identity/Permissions.cs e Roles.cs, Documento Mestre).
 * O frontend usa-os só para mostrar ou esconder acções; quem decide é sempre a API.
 */
export const Permissions = {
  // Equipa PREVITA (papéis de plataforma).
  /** Registar organizações (tenants) e o seu primeiro administrador. */
  PlatformTenantsManage: "platform.tenants.manage",
  /** Tabela de preços e adesões das empresas. */
  PlatformBillingManage: "platform.billing.manage",

  // Organização.
  OrganizationManage: "org.organization.manage",
  MembersRead: "identity.members.read",
  MembersManage: "identity.members.manage",
  CompaniesRead: "org.companies.read",
  CompaniesManage: "org.companies.manage",
  CompanyLimitsManage: "org.companies.limits.manage",
  WorkersRead: "org.workers.read",
  WorkersManage: "org.workers.manage",
  SupportRead: "org.support.read",
  /** Licenças da organização e das empresas (comprovativos e aprovação). */
  BillingManage: "billing.licenses.manage",

  // Tickets de suporte.
  SupportTicketsCreate: "support.tickets.create",
  SupportTicketsManage: "support.tickets.manage",
  SupportTicketsManageAll: "support.tickets.manage_all",
  SupportTicketsClinicalArea: "support.tickets.clinical_area",

  // Medicina do trabalho (ADR-025, docs/security/clinical-access.md da API).
  /** Ver exames: tipo, estado, datas e aptidão. Sem dados de saúde. */
  ClinicalExamsRead: "clinical.exams.read",
  /** Pedir exames (sem data), mudar os exames a fazer e cancelar o pedido. A empresa cliente pede; a prestadora marca. */
  ClinicalExamsManage: "clinical.exams.manage",
  /** Marcar e remarcar exames (data e hora), com ou sem pedido. Só a prestadora (clínica). */
  ClinicalExamsSchedule: "clinical.exams.schedule",
  /** Registar o resultado de cada exame. */
  ClinicalResultsWrite: "clinical.results.write",
  /** Ver resultados e notas clínicas (dados de saúde): só a equipa clínica. Cada leitura fica auditada. */
  ClinicalRecordsRead: "clinical.records.read",
  /** Concluir o exame e emitir a ficha de aptidão: só o médico do trabalho. */
  ClinicalAptitudeIssue: "clinical.aptitude.issue",
  /** Gerir o catálogo de exames da organização. */
  ClinicalCatalogManage: "clinical.catalog.manage",
  /** Ver o corpo clínico (médicos, enfermeiros, técnicos) e a cédula profissional de cada um. */
  ClinicalStaffRead: "clinical.staff.read",
  /** Registar médicos, enfermeiros e técnicos de laboratório: só o administrador da organização. */
  ClinicalStaffManage: "clinical.staff.manage",
} as const;

export type Permission = (typeof Permissions)[keyof typeof Permissions];

/**
 * Os dez papéis de uma organização (Documento Mestre), com o nome e o que cada um pode fazer.
 * Cada membro tem um único papel. Os papéis clínicos vêem dados de saúde e só um administrador da organização
 * os atribui.
 */
export const TenantRoles = {
  TENANT_ADMIN: {
    label: "Administrador da organização",
    description: "Gere toda a organização: empresas, limites, licenças, utilizadores, catálogo de exames e suporte. Não vê dados de saúde.",
  },
  COMPANY_ADMIN: {
    label: "Administrador de empresa",
    description: "Gere utilizadores e trabalhadores e pede exames só das empresas que lhe forem atribuídas. Vê as marcações feitas pela clínica.",
  },
  HR_MANAGER: {
    label: "Gestor de RH",
    description: "Gere os trabalhadores e pede exames; vê as marcações feitas pela clínica e a aptidão, nunca os resultados clínicos.",
  },
  OCCUPATIONAL_DOCTOR: {
    label: "Médico do trabalho",
    description: "Pede, agenda e realiza exames, vê resultados e notas clínicas, emite a ficha de aptidão e gere o catálogo.",
  },
  NURSE: {
    label: "Enfermeiro",
    description: "Pede e agenda exames, regista resultados e vê os dados clínicos. Não emite a aptidão.",
  },
  OCCUPATIONAL_TECHNICIAN: {
    label: "Técnico de SST",
    description: "Consulta empresas, trabalhadores e o estado e aptidão dos exames. Sem dados de saúde.",
  },
  RECEPTIONIST: {
    label: "Recepcionista",
    description: "Pede e agenda exames e consulta trabalhadores. Sem dados de saúde.",
  },
  LABORATORY_TECHNICIAN: {
    label: "Técnico de laboratório",
    description: "Pede e agenda exames, regista os resultados dos que realiza e vê os dados clínicos. Não emite a aptidão.",
  },
  EMPLOYEE: {
    label: "Colaborador",
    description: "Acede à sua conta e abre pedidos de suporte.",
  },
  AUDITOR: {
    label: "Auditor",
    description: "Só leitura: empresas, trabalhadores, utilizadores e estado dos exames. Sem dados de saúde.",
  },
} as const;

export type TenantRole = keyof typeof TenantRoles;
export const TenantRoleNames = Object.keys(TenantRoles) as TenantRole[];

/** Papéis da equipa PREVITA (não se atribuem pela organização). */
export const PlatformRoles = {
  PLATFORM_SUPER_ADMIN: { label: "Super administrador PREVITA" },
  PLATFORM_SUPPORT: { label: "Suporte PREVITA" },
} as const;

/** Papéis da equipa clínica: só um administrador da organização os atribui (IDENTITY.MEMBERSHIP.CLINICAL_ROLE_ADMIN_ONLY). */
export const ClinicalRoles: readonly TenantRole[] = ["OCCUPATIONAL_DOCTOR", "NURSE", "LABORATORY_TECHNICIAN"];

/** Papel por omissão de um membro novo. */
export const DefaultRole: TenantRole = "OCCUPATIONAL_TECHNICIAN";

export function isClinicalRole(role: string): boolean {
  return (ClinicalRoles as readonly string[]).includes(role);
}

export function isTenantRole(value: string): value is TenantRole {
  return Object.hasOwn(TenantRoles, value);
}

export function roleLabel(role: string): string {
  if (isTenantRole(role)) {
    return TenantRoles[role].label;
  }
  return Object.hasOwn(PlatformRoles, role) ? PlatformRoles[role as keyof typeof PlatformRoles].label : role;
}

/** Como o âmbito de empresas funciona em cada papel (mesmas regras que Membership.CheckScope na API). */
export type ScopeRule = "none" | "required" | "optional";

export function scopeRule(role: string): ScopeRule {
  return role === "TENANT_ADMIN" ? "none" : role === "COMPANY_ADMIN" ? "required" : "optional";
}
