"use client";

import { useActionState } from "react";
import { Field, FormAlert, SubmitButton } from "./form";
import { initialFormState, type FormState } from "./form-state";

interface NameFormProps {
  readonly action: (previous: FormState, form: FormData) => Promise<FormState>;
  readonly name: string;
  readonly maxLength: number;
  /** Identificador e versão do registo (a versão vai no If-Match). */
  readonly hidden: Readonly<Record<string, string>>;
}

/** Mudar o nome de um registo (organização, empresa). */
export function NameForm({ action, name, maxLength, hidden }: NameFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);

  return (
    <form action={formAction} className="form" noValidate>
      <FormAlert state={state} />
      {Object.entries(hidden).map(([field, value]) => (
        <input key={field} type="hidden" name={field} value={value} />
      ))}
      <Field name="name" label="Nome" state={state} required maxLength={maxLength} defaultValue={name} />
      <div className="form-actions">
        <SubmitButton pendingLabel="A guardar…">Guardar nome</SubmitButton>
      </div>
    </form>
  );
}
