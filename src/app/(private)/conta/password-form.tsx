"use client";

import { useActionState } from "react";
import { MinPasswordLength } from "@/core/identity/domain";
import { Field, FormAlert, SubmitButton } from "@/ui/form";
import { initialFormState } from "@/ui/form-state";
import { changePasswordAction } from "./actions";

export function PasswordForm() {
  const [state, action] = useActionState(changePasswordAction, initialFormState);

  return (
    <form action={action} className="form" noValidate>
      <FormAlert state={state} />
      <Field name="currentPassword" label="Palavra-passe actual" type="password" autoComplete="current-password" state={state} required revealable />
      <Field
        name="newPassword"
        label="Nova palavra-passe"
        type="password"
        autoComplete="new-password"
        state={state}
        required
        revealable
        hint={`Pelo menos ${MinPasswordLength} caracteres.`}
      />
      <Field name="confirmation" label="Repita a nova palavra-passe" type="password" autoComplete="new-password" state={state} required revealable />
      <div className="form-actions">
        <SubmitButton pendingLabel="A guardar…">Mudar palavra-passe</SubmitButton>
      </div>
    </form>
  );
}
