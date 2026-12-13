"use client";

import { useActionState } from "react";
import { Field, FormAlert, SubmitButton } from "@/ui/form";
import { initialFormState } from "@/ui/form-state";
import { loginAction } from "./actions";

export function LoginForm({ next }: { readonly next: string | null }) {
  const [state, action] = useActionState(loginAction, initialFormState);

  return (
    <form action={action} className="form" noValidate>
      <FormAlert state={state} />
      {next && <input type="hidden" name="next" value={next} />}
      <Field name="email" label="Email" type="email" autoComplete="username" state={state} required autoFocus />
      <Field name="password" label="Password" type="password" autoComplete="current-password" state={state} required />
      <SubmitButton pendingLabel="A entrar…">Entrar</SubmitButton>
    </form>
  );
}
