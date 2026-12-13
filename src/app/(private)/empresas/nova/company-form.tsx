"use client";

import Link from "next/link";
import { useActionState } from "react";
import { CompanyNameMaxLength } from "@/core/organization/company";
import { Field, FormAlert, SubmitButton } from "@/ui/form";
import { initialFormState } from "@/ui/form-state";
import { createCompanyAction } from "./actions";

export function CompanyForm() {
  const [state, action] = useActionState(createCompanyAction, initialFormState);

  return (
    <form action={action} className="form" noValidate>
      <FormAlert state={state} />
      <Field name="name" label="Nome" state={state} required maxLength={CompanyNameMaxLength} autoFocus />
      <Field name="taxNumber" label="NIF" state={state} required maxLength={20} hint="De 5 a 20 letras ou dígitos, sem espaços." />
      <div className="form-actions">
        <SubmitButton pendingLabel="A registar…">Registar empresa</SubmitButton>
        <Link href="/empresas">Cancelar</Link>
      </div>
    </form>
  );
}
