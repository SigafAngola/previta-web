"use client";

import { useState } from "react";
import { DefaultRole, isClinicalRole, scopeRule, TenantRoleNames, TenantRoles, type TenantRole } from "@/core/security/access";
import { ChoiceList } from "./form";
import type { FormState } from "./form-state";

export interface CompanyOption {
  readonly id: string;
  readonly name: string;
  readonly taxNumber: string;
}

interface RoleScopeFieldsProps {
  readonly state: FormState;
  /** Empresas que quem edita pode atribuir (a API já as limita ao seu âmbito). */
  readonly companies: readonly CompanyOption[];
  /** Só administradores dão o papel de administrador e os papéis clínicos (médico, enfermeiro, técnico). */
  readonly canGrantAdmin: boolean;
  /** Quem edita tem âmbito (administrador de empresa): todos os membros que cria ficam limitados às suas empresas. */
  readonly scopedEditor: boolean;
}

/**
 * Papel (um só) e empresas do membro. As empresas aparecem conforme o papel: o administrador vê todas,
 * o administrador de empresa tem de ter pelo menos uma, os outros papéis podem ficar com todas ou só algumas.
 */
export function RoleScopeFields({ state, companies, canGrantAdmin, scopedEditor }: RoleScopeFieldsProps) {
  const sent = state.values?.roles;
  const initial = (Array.isArray(sent) ? sent[0] : typeof sent === "string" ? sent : undefined) ?? DefaultRole;
  const [role, setRole] = useState<string>(initial);
  const roles = TenantRoleNames.filter((name) => canGrantAdmin || (name !== "TENANT_ADMIN" && !isClinicalRole(name)));
  const rule = scopeRule(role);
  const required = rule === "required" || (scopedEditor && rule !== "none");

  return (
    <>
      <div onChange={(event) => setRole((event.target as HTMLInputElement).value)}>
        <ChoiceList
          name="roles"
          legend="Papel"
          kind="radio"
          state={{ ...state, values: { ...state.values, roles: [role] } }}
          options={roles.map((name: TenantRole) => ({ value: name, label: TenantRoles[name].label, detail: TenantRoles[name].description }))}
        />
      </div>
      {rule === "none" ? (
        <p className="field-hint">O administrador tem acesso a todas as empresas da organização.</p>
      ) : companies.length === 0 ? (
        <p className="alert alert-info">Registe primeiro uma empresa: {required ? "este papel exige" : "pode limitar o acesso a"} pelo menos uma.</p>
      ) : (
        <ChoiceList
          name="companyScope"
          legend={required ? "Empresas (obrigatório)" : "Empresas (opcional)"}
          hint={
            required
              ? "O membro só vê e gere as empresas escolhidas."
              : "Sem nenhuma escolhida, o membro trabalha com todas as empresas da organização."
          }
          state={state}
          options={companies.map((c) => ({ value: c.id, label: c.name, detail: `NIF ${c.taxNumber}` }))}
        />
      )}
    </>
  );
}
