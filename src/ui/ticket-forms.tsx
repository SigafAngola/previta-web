"use client";

import { useActionState } from "react";
import {
  priorityLabel,
  statusLabel,
  TicketAreaLabels,
  TicketAreas,
  TicketBodyMaxLength,
  TicketCategories,
  TicketCategoryLabels,
  TicketPriorities,
  TicketPriorityLabels,
  TicketSubjectMaxLength,
} from "@/core/support/ticket";
import { Field, FormAlert, SelectField, SubmitButton } from "./form";
import { fieldError, initialFormState, type FormState } from "./form-state";

type Action = (previous: FormState, form: FormData) => Promise<FormState>;

function TextArea({ name, label, state, rows, hint, required }: { readonly name: string; readonly label: string; readonly state: FormState; readonly rows: number; readonly hint?: string; readonly required?: boolean }) {
  const error = fieldError(state, name);
  const sent = state.values?.[name];
  const describedBy = [hint ? `${name}-hint` : null, error ? `${name}-error` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <textarea
        id={name}
        name={name}
        rows={rows}
        maxLength={TicketBodyMaxLength}
        required={required}
        defaultValue={typeof sent === "string" ? sent : ""}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
      />
      {hint && (
        <p className="field-hint" id={`${name}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field-error" id={`${name}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

const options = <T extends string>(values: readonly T[], labels: Readonly<Record<T, string>>) => values.map((value) => ({ value, label: labels[value] }));

export function OpenTicketForm({ action }: { readonly action: Action }) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="form ticket-form" noValidate>
      <FormAlert state={state} />
      <Field name="subject" label="Assunto" state={state} required maxLength={TicketSubjectMaxLength} placeholder="ex.: Não consigo registar um trabalhador" />
      <div className="ticket-form-grid">
        <SelectField name="category" label="Tipo de pedido" state={state} options={options(TicketCategories, TicketCategoryLabels)} placeholder="Seleccione" required />
        <SelectField name="area" label="Área" state={state} options={options(TicketAreas, TicketAreaLabels)} defaultValue="General" />
        <SelectField name="priority" label="Prioridade" state={state} options={options(TicketPriorities, TicketPriorityLabels)} defaultValue="Normal" />
      </div>
      <TextArea
        name="message"
        label="Descrição"
        state={state}
        rows={6}
        required
        hint="Diga o que estava a fazer e o que aconteceu. Não escreva dados clínicos de trabalhadores: esta área só serve para encaminhar o pedido."
      />
      <div className="form-actions">
        <SubmitButton pendingLabel="A enviar…">Enviar pedido</SubmitButton>
      </div>
    </form>
  );
}

export function ReplyTicketForm({ action, ticketId, isAgent }: { readonly action: Action; readonly ticketId: string; readonly isAgent: boolean }) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="form ticket-form" noValidate>
      <FormAlert state={state} />
      <input type="hidden" name="ticketId" value={ticketId} />
      <TextArea name="body" label="Resposta" state={state} rows={4} required />
      {isAgent && (
        <label className="checkbox">
          <input type="checkbox" name="internal" /> Nota interna (só a equipa de suporte vê)
        </label>
      )}
      <div className="form-actions">
        <SubmitButton pendingLabel="A enviar…">Responder</SubmitButton>
      </div>
    </form>
  );
}

export function TicketStatusForm({ action, ticketId, allowed }: { readonly action: Action; readonly ticketId: string; readonly allowed: readonly string[] }) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="ticket-inline-form">
      <FormAlert state={state} />
      <input type="hidden" name="ticketId" value={ticketId} />
      <div className="field field-inline">
        <label htmlFor="status">Mudar estado</label>
        <select id="status" name="status" required defaultValue="">
          <option value="" disabled>
            Seleccione
          </option>
          {allowed.map((status) => (
            <option key={status} value={status}>
              {statusLabel(status)}
            </option>
          ))}
        </select>
      </div>
      <SubmitButton pendingLabel="A guardar…" tone="default">
        Aplicar
      </SubmitButton>
    </form>
  );
}

export function TicketPriorityForm({ action, ticketId, current }: { readonly action: Action; readonly ticketId: string; readonly current: string }) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="ticket-inline-form">
      <FormAlert state={state} />
      <input type="hidden" name="ticketId" value={ticketId} />
      <div className="field field-inline">
        <label htmlFor="priority">Prioridade</label>
        <select id="priority" name="priority" defaultValue={current}>
          {TicketPriorities.map((priority) => (
            <option key={priority} value={priority}>
              {priorityLabel(priority)}
            </option>
          ))}
        </select>
      </div>
      <SubmitButton pendingLabel="A guardar…" tone="default">
        Aplicar
      </SubmitButton>
    </form>
  );
}
