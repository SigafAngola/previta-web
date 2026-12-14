"use client";

import { useActionState } from "react";
import { ChoiceList, FormAlert, SelectField, SubmitButton } from "./form";
import { initialFormState, type FormState } from "./form-state";

export function ExamRequestForm({
  action,
  workers,
  workerId,
  examTypes,
  canSchedule,
}: {
  readonly action: (previous: FormState, form: FormData) => Promise<FormState>;
  readonly workers: readonly { readonly value: string; readonly label: string }[];
  readonly workerId?: string;
  readonly examTypes: readonly { readonly value: string; readonly label: string }[];
  /** Só a prestadora marca: a empresa cliente pede sem data e a clínica agenda depois. */
  readonly canSchedule: boolean;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="form exam-request-form">
      <FormAlert state={state} />
      <SelectField name="workerId" label="Trabalhador" state={state} options={workers} placeholder="Seleccione o trabalhador" defaultValue={workerId} required />
      <div className="field">
        <label htmlFor="kind">Tipo de exame</label>
        <select id="kind" name="kind" defaultValue="Admission" required>
          <option value="Admission">Admissão</option>
          <option value="Periodic">Periódico</option>
          <option value="ReturnToWork">Regresso ao trabalho</option>
          <option value="JobChange">Mudança de função</option>
          <option value="Dismissal">Saída</option>
          <option value="Occasional">Ocasional</option>
        </select>
      </div>
      {canSchedule ? (
        <div className="field">
          <label htmlFor="scheduledFor">Agendamento</label>
          <input id="scheduledFor" name="scheduledFor" type="datetime-local" />
          <p className="field-hint">Opcional. Sem data, fica como pedido; pode agendar ou remarcar depois.</p>
        </div>
      ) : (
        <p className="field-hint">A clínica marca a data e a hora; a marcação aparece na lista de exames.</p>
      )}
      <ChoiceList name="examTypeIds" legend="Exames complementares" state={state} options={examTypes} kind="checkbox" hint="Seleccione pelo menos um exame." />
      <div className="form-actions">
        <SubmitButton pendingLabel="A solicitar…">Solicitar exame</SubmitButton>
      </div>
    </form>
  );
}
