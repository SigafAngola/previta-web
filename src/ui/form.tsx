"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";
import { fieldError, type FormState } from "./form-state";

interface FieldProps {
  readonly name: string;
  readonly label: string;
  readonly state: FormState;
  readonly type?: "text" | "email" | "password" | "search";
  readonly autoComplete?: string;
  readonly hint?: string;
  readonly required?: boolean;
  readonly maxLength?: number;
  readonly defaultValue?: string;
  readonly autoFocus?: boolean;
}

/** Campo com etiqueta, ajuda e erro ligados por aria-describedby. */
export function Field({ name, label, state, type = "text", hint, defaultValue, ...input }: FieldProps) {
  const error = fieldError(state, name);
  const sent = state.values?.[name];
  const value = typeof sent === "string" ? sent : defaultValue;
  const describedBy = [hint ? `${name}-hint` : null, error ? `${name}-error` : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        // Muda a key quando o servidor devolve valores, para o input mostrar o valor enviado.
        key={value}
        defaultValue={type === "password" ? undefined : value}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        {...input}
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

interface ChoiceListProps {
  readonly name: string;
  readonly legend: string;
  readonly state: FormState;
  readonly options: readonly { readonly value: string; readonly label: string; readonly detail?: string }[];
  readonly hint?: string;
}

/** Grupo de caixas de escolha múltipla (papéis, empresas). */
export function ChoiceList({ name, legend, state, options, hint }: ChoiceListProps) {
  const error = fieldError(state, name);
  const sent = state.values?.[name];
  const selected = new Set(Array.isArray(sent) ? sent : typeof sent === "string" ? [sent] : []);

  return (
    <fieldset className="field" aria-describedby={error ? `${name}-error` : undefined}>
      <legend>{legend}</legend>
      {hint && <p className="field-hint">{hint}</p>}
      <div className="choices">
        {options.map((option) => (
          <label key={option.value} className="choice">
            <input type="checkbox" name={name} value={option.value} defaultChecked={selected.has(option.value)} />
            <span>
              {option.label}
              {option.detail && <small>{option.detail}</small>}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p className="field-error" id={`${name}-error`}>
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function SubmitButton({ children, pendingLabel }: { readonly children: ReactNode; readonly pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="button button-primary" disabled={pending} aria-disabled={pending}>
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Mensagem geral do formulário, anunciada aos leitores de ecrã. */
export function FormAlert({ state }: { readonly state: FormState }) {
  if (!state.message) {
    return null;
  }
  return (
    <div className="alert alert-error" role="alert">
      <p>{state.message}</p>
      {state.traceId && <p className="alert-trace">Referência: {state.traceId}</p>}
    </div>
  );
}
