"use client";

import { useActionState } from "react";
import { TenantNameMaxLength } from "@/core/platform/tenant";
import { Field, FormAlert, SubmitButton } from "@/ui/form";
import { initialFormState } from "@/ui/form-state";
import { createTenantAction } from "./actions";

export function TenantForm() {
  const [state, action] = useActionState(createTenantAction, initialFormState);

  return (
    <form action={action} className="form" noValidate>
      <FormAlert state={state} />
      <Field name="name" label="Nome" state={state} required maxLength={TenantNameMaxLength} />
      <Field
        name="code"
        label="Código"
        state={state}
        required
        maxLength={63}
        hint="Identificador curto e único: letras minúsculas, dígitos e hífen (ex.: clinica-luanda)."
      />
      <div className="form-actions">
        <SubmitButton pendingLabel="A criar…">Criar organização</SubmitButton>
      </div>
    </form>
  );
}
