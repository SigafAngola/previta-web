"use client";

import { useActionState } from "react";
import { DisplayNameMaxLength, MinPasswordLength, OrganizationNameMaxLength } from "@/core/identity/domain";
import { Field, FormAlert, SubmitButton } from "@/ui/form";
import { initialFormState } from "@/ui/form-state";
import { BuildingIcon, LockIcon, MailIcon, UserIcon } from "@/ui/icons";
import { registerAction } from "./actions";

export function RegisterForm() {
  const [state, action] = useActionState(registerAction, initialFormState);

  return (
    <form action={action} className="form login-form" noValidate>
      <FormAlert state={state} />
      <Field
        name="organizationName"
        label="Nome da organização"
        autoComplete="organization"
        state={state}
        required
        autoFocus
        maxLength={OrganizationNameMaxLength}
        icon={<BuildingIcon />}
      />
      <Field name="displayName" label="O seu nome" autoComplete="name" state={state} required maxLength={DisplayNameMaxLength} icon={<UserIcon />} />
      <Field name="email" label="Email" type="email" autoComplete="email" state={state} required icon={<MailIcon />} />
      <Field
        name="password"
        label="Palavra-passe"
        type="password"
        autoComplete="new-password"
        state={state}
        required
        icon={<LockIcon />}
        revealable
        hint={`Pelo menos ${MinPasswordLength} caracteres.`}
      />
      <Field name="confirmation" label="Repita a palavra-passe" type="password" autoComplete="new-password" state={state} required icon={<LockIcon />} />
      <SubmitButton pendingLabel="A criar…">Criar organização</SubmitButton>
    </form>
  );
}
