"use client";

import Link from "next/link";
import { useActionState } from "react";
import { MinPasswordLength } from "@/core/identity/domain";
import { Field, FormAlert, SubmitButton } from "@/ui/form";
import { initialFormState, type FormState } from "@/ui/form-state";
import { LockIcon, MailIcon } from "@/ui/icons";
import { requestCodeAction, resetPasswordAction, verifyCodeAction } from "./actions";

/** Três passos: email, código de 6 algarismos (enviado por email) e nova palavra-passe. */
export function ResetFlow() {
  const [requested, request] = useActionState(requestCodeAction, initialFormState);
  const [verified, verify] = useActionState(verifyCodeAction, initialFormState);
  const [reset, save] = useActionState(resetPasswordAction, initialFormState);

  // O passo actual é o do formulário mais adiantado que já respondeu.
  const latest: FormState = stepOf(reset) ? reset : stepOf(verified) ? verified : requested;
  const step = stepOf(latest) ?? "email";
  const email = String(latest.values?.email ?? "");
  const codeLength = String(latest.values?.codeLength ?? requested.values?.codeLength ?? "6");

  if (step === "password") {
    return (
      <form action={save} className="form login-form" noValidate>
        <FormAlert state={reset} />
        <p className="login-subtitle">Código confirmado. Escolha a nova palavra-passe.</p>
        <input type="hidden" name="email" value={email} />
        <Field
          name="newPassword"
          label="Nova palavra-passe"
          type="password"
          autoComplete="new-password"
          state={reset}
          required
          revealable
          autoFocus
          icon={<LockIcon />}
          hint={`Pelo menos ${MinPasswordLength} caracteres. Todas as sessões abertas terminam.`}
        />
        <Field name="confirmation" label="Repita a palavra-passe" type="password" autoComplete="new-password" state={reset} required icon={<LockIcon />} />
        <SubmitButton pendingLabel="A guardar…">Guardar palavra-passe</SubmitButton>
      </form>
    );
  }

  if (step === "code") {
    return (
      <form action={verify} className="form login-form" noValidate>
        <FormAlert state={verified} />
        <p className="login-subtitle">
          Se <strong>{email}</strong> tiver conta, enviámos um código de {codeLength} algarismos. Veja também a pasta de spam.
        </p>
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="codeLength" value={codeLength} />
        <Field name="code" label="Código" state={verified} required inputMode="numeric" autoComplete="one-time-code" maxLength={10} autoFocus />
        <SubmitButton pendingLabel="A confirmar…">Confirmar código</SubmitButton>
        <p className="login-switch">
          Não recebeu? <Link href="/recuperar-password">Pedir outro código</Link>
        </p>
      </form>
    );
  }

  return (
    <form action={request} className="form login-form" noValidate>
      <FormAlert state={latest === reset ? reset : requested} />
      <Field name="email" label="Email" type="email" autoComplete="username" state={requested} required autoFocus icon={<MailIcon />} />
      <SubmitButton pendingLabel="A enviar…">Enviar código</SubmitButton>
    </form>
  );
}

function stepOf(state: FormState): string | undefined {
  const step = state.values?.step;
  return typeof step === "string" ? step : undefined;
}
