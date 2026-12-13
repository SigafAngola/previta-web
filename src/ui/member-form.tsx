"use client";

import Link from "next/link";
import { useActionState } from "react";
import { DisplayNameMaxLength, MinPasswordLength } from "@/core/identity/domain";
import { TenantRoles } from "@/core/security/access";
import { ChoiceList, Field, FormAlert, SubmitButton } from "./form";
import { initialFormState, type FormState } from "./form-state";

interface MemberFormProps {
  readonly action: (previous: FormState, form: FormData) => Promise<FormState>;
  readonly cancelHref: string;
  /** Empresas para limitar o âmbito. Vazio = sem escolha de âmbito (vê todas as empresas). */
  readonly companies?: readonly { readonly id: string; readonly name: string; readonly taxNumber: string }[];
  readonly hidden?: Readonly<Record<string, string>>;
  readonly submitLabel?: string;
}

const roleOptions = Object.entries(TenantRoles).map(([value, label]) => ({ value, label }));

/** Formulário de novo membro, usado no tenant activo e na plataforma (primeiro TENANT_ADMIN). */
export function MemberForm({ action, cancelHref, companies = [], hidden = {}, submitLabel = "Adicionar membro" }: MemberFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);

  return (
    <form action={formAction} className="form" noValidate>
      <FormAlert state={state} />
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Field name="displayName" label="Nome" state={state} required maxLength={DisplayNameMaxLength} autoFocus />
      <Field name="email" label="Email" type="email" autoComplete="off" state={state} required />
      <Field
        name="initialPassword"
        label="Password inicial"
        type="password"
        autoComplete="new-password"
        state={state}
        required
        hint={`Pelo menos ${MinPasswordLength} caracteres. Se a pessoa já tiver conta noutra organização, a password dela não muda.`}
      />
      <ChoiceList name="roles" legend="Papéis" state={state} options={roleOptions} />
      {companies.length > 0 && (
        <ChoiceList
          name="companyScope"
          legend="Âmbito de empresas (opcional)"
          hint="Sem nenhuma escolhida, o membro vê todas as empresas da organização."
          state={state}
          options={companies.map((c) => ({ value: c.id, label: c.name, detail: `NIF ${c.taxNumber}` }))}
        />
      )}
      <div className="form-actions">
        <SubmitButton pendingLabel="A guardar…">{submitLabel}</SubmitButton>
        <Link href={cancelHref}>Cancelar</Link>
      </div>
    </form>
  );
}
