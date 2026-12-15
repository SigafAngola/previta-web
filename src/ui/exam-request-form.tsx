"use client";

import { useActionState, useState } from "react";
import { ChoiceList, FormAlert, SubmitButton } from "./form";
import { fieldError, initialFormState, type FormState } from "./form-state";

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
  const [workerSearch, setWorkerSearch] = useState("");
  const [selectedWorkerId, setSelectedWorkerId] = useState(workerId ?? "");
  const workerError = fieldError(state, "workerId");
  const selectedWorker = workers.find((worker) => worker.value === selectedWorkerId);
  const matchingWorkers = workers.filter((worker) =>
    worker.label.toLocaleLowerCase("pt").includes(workerSearch.trim().toLocaleLowerCase("pt")),
  );
  const visibleWorkers = selectedWorker && !matchingWorkers.some((worker) => worker.value === selectedWorker.value)
    ? [selectedWorker, ...matchingWorkers]
    : matchingWorkers;

  return (
    <form action={formAction} className="form exam-request-form">
      <FormAlert state={state} />
      <div className="field worker-picker">
        <label htmlFor="workerSearch">Pesquisar trabalhador</label>
        <input
          id="workerSearch"
          type="search"
          value={workerSearch}
          onChange={(event) => setWorkerSearch(event.target.value)}
          placeholder="Nome ou número do BI"
          autoComplete="off"
        />
        <label htmlFor="workerId">Trabalhador</label>
        <select
          id="workerId"
          name="workerId"
          value={selectedWorkerId}
          onChange={(event) => setSelectedWorkerId(event.target.value)}
          required
          aria-invalid={workerError ? true : undefined}
          aria-describedby={workerError ? "workerId-error" : undefined}
        >
          <option value="">Seleccione o trabalhador</option>
          {visibleWorkers.map((worker) => <option key={worker.value} value={worker.value}>{worker.label}</option>)}
        </select>
        {visibleWorkers.length === 0 && <p className="field-hint">Nenhum trabalhador corresponde à pesquisa.</p>}
        {workerError && <p className="field-error" id="workerId-error">{workerError}</p>}
      </div>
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
          <p className="field-hint">Opcional. Sem data, fica como pedido; pode agendar ou remarcar depois. Não pode ser num dia que já passou.</p>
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
