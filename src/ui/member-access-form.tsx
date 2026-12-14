"use client";

import { useActionState } from "react";
import { FormAlert, SubmitButton } from "./form";
import type { FormState } from "./form-state";
import { RoleScopeFields, type CompanyOption } from "./role-scope-fields";

interface MemberAccessFormProps {
  readonly action: (previous: FormState, form: FormData) => Promise<FormState>;
  readonly membershipId: string;
  readonly version: number;
  readonly roles: readonly string[];
  readonly companyScope: readonly string[];
  readonly companies: readonly CompanyOption[];
  readonly canGrantAdmin: boolean;
  readonly scopedEditor: boolean;
}

/** Papel e empresas de um membro existente, já marcados com os valores actuais. */
export function MemberAccessForm({ action, membershipId, version, roles, companyScope, companies, canGrantAdmin, scopedEditor }: MemberAccessFormProps) {
  const [state, formAction] = useActionState<FormState, FormData>(action, { values: { roles, companyScope } });

  return (
    <form action={formAction} className="form" noValidate>
      <FormAlert state={state} />
      <input type="hidden" name="membershipId" value={membershipId} />
      <input type="hidden" name="version" value={String(version)} />
      <RoleScopeFields state={state} companies={companies} canGrantAdmin={canGrantAdmin} scopedEditor={scopedEditor} />
      <div className="form-actions">
        <SubmitButton pendingLabel="A guardar…">Guardar acesso</SubmitButton>
      </div>
    </form>
  );
}
