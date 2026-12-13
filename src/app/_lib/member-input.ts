import type { NewMember } from "@/core/identity/domain";
import type { FormState } from "@/ui/form-state";
import { list, text } from "./form-data";

export function memberFrom(form: FormData): NewMember {
  return {
    email: text(form, "email"),
    displayName: text(form, "displayName"),
    initialPassword: text(form, "initialPassword"),
    roles: list(form, "roles"),
    companyScope: list(form, "companyScope"),
  };
}

/** Valores para repor no formulário depois de um erro. A password fica de fora. */
export function memberValues(member: NewMember): FormState["values"] {
  return { email: member.email, displayName: member.displayName, roles: member.roles, companyScope: member.companyScope };
}
