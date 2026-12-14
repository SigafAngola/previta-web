"use client";

import { useActionState } from "react";
import { Field, FormAlert, SubmitButton } from "@/ui/form";
import { initialFormState } from "@/ui/form-state";
import { LockIcon, MailIcon } from "@/ui/icons";
import { loginAction } from "./actions";

export function LoginForm({ next }: { readonly next: string | null }) {
  const [state, action] = useActionState(loginAction, initialFormState);
  // Ligado por omissão; depois de um erro, repõe o que a pessoa tinha escolhido.
  const remember = state.values ? state.values.remember === "1" : true;

  return (
    <form action={action} className="form login-form" noValidate>
      <FormAlert state={state} />
      {next && <input type="hidden" name="next" value={next} />}
      <Field
        name="email"
        label="Email"
        type="email"
        autoComplete="username"
        state={state}
        required
        autoFocus
        icon={<MailIcon />}
      />
      <Field
        name="password"
        label="Palavra-passe"
        type="password"
        autoComplete="current-password"
        state={state}
        required
        icon={<LockIcon />}
        revealable
      />
      <label className="checkbox">
        {/* key: repõe a escolha quando o servidor devolve o formulário com erros. */}
        <input key={String(remember)} type="checkbox" name="remember" value="1" defaultChecked={remember} />
        <span>Manter sessão iniciada</span>
      </label>
      <SubmitButton pendingLabel="A entrar…">Entrar</SubmitButton>
    </form>
  );
}
