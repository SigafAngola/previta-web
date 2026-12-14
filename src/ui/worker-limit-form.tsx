"use client";

import { useActionState } from "react";
import { Field, FormAlert, SubmitButton } from "./form";
import { initialFormState, type FormState } from "./form-state";

interface WorkerLimitFormProps {
  readonly action: (previous: FormState, form: FormData) => Promise<FormState>;
  readonly companyId: string;
  readonly version: number;
  readonly maxWorkers: number | null;
  readonly activeWorkers: number;
}

/** Máximo de trabalhadores activos de uma empresa; vazio = sem limite. */
export function WorkerLimitForm({ action, companyId, version, maxWorkers, activeWorkers }: WorkerLimitFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);

  return (
    <form action={formAction} className="form" noValidate>
      <FormAlert state={state} />
      <input type="hidden" name="companyId" value={companyId} />
      <input type="hidden" name="version" value={String(version)} />
      <input type="hidden" name="activeWorkers" value={String(activeWorkers)} />
      <Field
        name="maxWorkers"
        label="Máximo de trabalhadores activos"
        inputMode="numeric"
        placeholder="Sem limite"
        state={state}
        defaultValue={maxWorkers === null ? "" : String(maxWorkers)}
        hint={`Deixe vazio para não limitar. Não pode ser inferior aos ${activeWorkers} activos.`}
      />
      <div className="form-actions">
        <SubmitButton pendingLabel="A guardar…">Guardar limite</SubmitButton>
      </div>
    </form>
  );
}
