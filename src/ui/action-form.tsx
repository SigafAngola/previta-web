"use client";

import { useActionState, type FormEvent } from "react";
import { FormAlert, SubmitButton } from "./form";
import { initialFormState, type FormState } from "./form-state";

interface ActionFormProps {
  readonly action: (previous: FormState, form: FormData) => Promise<FormState>;
  readonly hidden: Readonly<Record<string, string>>;
  readonly label: string;
  readonly pendingLabel: string;
  readonly tone?: "primary" | "danger" | "default";
  /** Pergunta de confirmação antes de enviar (acções que tiram acesso a alguém). */
  readonly confirm?: string;
}

/** Botão que corre uma Server Action (suspender, revogar, ...) e mostra o erro, se houver, por cima. */
export function ActionForm({ action, hidden, label, pendingLabel, tone = "default", confirm }: ActionFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (confirm && !window.confirm(confirm)) {
      event.preventDefault();
    }
  };

  return (
    <form action={formAction} onSubmit={onSubmit} className="form">
      <FormAlert state={state} />
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <SubmitButton pendingLabel={pendingLabel} tone={tone}>
        {label}
      </SubmitButton>
    </form>
  );
}
