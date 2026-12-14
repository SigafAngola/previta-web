"use client";

import Link from "next/link";
import { useActionState } from "react";
import { DisplayNameMaxLength, MinPasswordLength } from "@/core/identity/domain";
import { Field, FormAlert, SubmitButton } from "./form";
import { initialFormState, type FormState } from "./form-state";
import { RoleScopeFields, type CompanyOption } from "./role-scope-fields";

interface MemberFormProps {
  readonly action: (previous: FormState, form: FormData) => Promise<FormState>;
  readonly cancelHref: string;
  readonly companies: readonly CompanyOption[];
  readonly canGrantAdmin: boolean;
  readonly scopedEditor: boolean;
  /** Campos escondidos (ex.: tenantId no formulário da plataforma). */
  readonly hidden?: Readonly<Record<string, string>>;
}

/** Formulário de novo membro da organização activa. */
export function MemberForm({ action, cancelHref, companies, canGrantAdmin, scopedEditor, hidden }: MemberFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);

  return (
    <form action={formAction} className="form" noValidate>
      <FormAlert state={state} />
      {Object.entries(hidden ?? {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Field name="displayName" label="Nome" state={state} required maxLength={DisplayNameMaxLength} autoFocus />
      <Field name="email" label="Email" type="email" autoComplete="off" state={state} required />
      <Field
        name="initialPassword"
        label="Palavra-passe inicial"
        type="password"
        autoComplete="new-password"
        state={state}
        required
        revealable
        hint={`Pelo menos ${MinPasswordLength} caracteres. Se a pessoa já tiver conta noutra organização, a palavra-passe dela não muda.`}
      />
      <RoleScopeFields state={state} companies={companies} canGrantAdmin={canGrantAdmin} scopedEditor={scopedEditor} />
      <div className="form-actions">
        <SubmitButton pendingLabel="A guardar…">Adicionar membro</SubmitButton>
        <Link href={cancelHref}>Cancelar</Link>
      </div>
    </form>
  );
}
