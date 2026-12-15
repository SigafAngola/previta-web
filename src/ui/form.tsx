"use client";

import { useState, type ChangeEventHandler, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { fieldError, type FormState } from "./form-state";
import { EyeIcon, EyeOffIcon } from "./icons";

interface FieldProps {
  readonly name: string;
  readonly label: string;
  readonly state: FormState;
  readonly type?: "text" | "email" | "password" | "search" | "tel" | "number" | "file" | "date";
  readonly autoComplete?: string;
  readonly hint?: string;
  readonly required?: boolean;
  readonly maxLength?: number;
  readonly defaultValue?: string;
  readonly autoFocus?: boolean;
  readonly inputMode?: "numeric" | "text";
  readonly placeholder?: string;
  /** Ícone decorativo à esquerda, dentro do campo. */
  readonly icon?: ReactNode;
  /** Só para type="password": botão para mostrar e ocultar o que foi escrito. */
  readonly revealable?: boolean;
  readonly disabled?: boolean;
  readonly value?: string;
  readonly onChange?: ChangeEventHandler<HTMLInputElement>;
  /** Só para type="number". */
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  /** Só para type="file": tipos aceites (ex.: "image/png,image/jpeg"). */
  readonly accept?: string;
}

/** Campo com etiqueta, ajuda e erro ligados por aria-describedby. */
export function Field({ name, label, state, type = "text", hint, defaultValue, icon, revealable, value: controlledValue, onChange, ...input }: FieldProps) {
  const [revealed, setRevealed] = useState(false);
  const error = fieldError(state, name);
  const sent = state.values?.[name];
  const value = typeof sent === "string" ? sent : defaultValue;
  const describedBy = [hint ? `${name}-hint` : null, error ? `${name}-error` : null].filter(Boolean).join(" ") || undefined;

  const canReveal = revealable && type === "password";
  const control = (
    <input
      id={name}
      name={name}
      type={canReveal && revealed ? "text" : type}
      // Muda a key quando o servidor devolve valores, para o input mostrar o valor enviado.
      key={controlledValue === undefined ? value : undefined}
      defaultValue={type === "password" || type === "file" || controlledValue !== undefined ? undefined : value}
      value={controlledValue}
      onChange={onChange}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy}
      {...input}
    />
  );

  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {icon || canReveal ? (
        <div className={["input-group", icon ? "has-icon" : null, canReveal ? "has-action" : null].filter(Boolean).join(" ")}>
          {icon && <span className="input-icon">{icon}</span>}
          {control}
          {canReveal && (
            <button
              type="button"
              className="input-action"
              onClick={() => setRevealed((shown) => !shown)}
              aria-pressed={revealed}
              aria-label={revealed ? "Ocultar palavra-passe" : "Mostrar palavra-passe"}
              aria-controls={name}
            >
              {revealed ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          )}
        </div>
      ) : (
        control
      )}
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
  /** "radio" para escolher um só (ex.: o papel). */
  readonly kind?: "checkbox" | "radio";
}

/** Grupo de escolhas: várias (caixas, ex.: empresas) ou uma só (botões de opção, ex.: papel). */
export function ChoiceList({ name, legend, state, options, hint, kind = "checkbox" }: ChoiceListProps) {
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
            <input type={kind} name={name} value={option.value} defaultChecked={selected.has(option.value)} />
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

interface SelectFieldProps {
  readonly name: string;
  readonly label: string;
  readonly state: FormState;
  readonly options: readonly { readonly value: string; readonly label: string }[];
  readonly placeholder?: string;
  readonly defaultValue?: string;
  readonly hint?: string;
  readonly required?: boolean;
}

/** Lista de escolha com etiqueta, ajuda e erro, como o Field. */
export function SelectField({ name, label, state, options, placeholder, defaultValue, hint, required }: SelectFieldProps) {
  const error = fieldError(state, name);
  const sent = state.values?.[name];
  const value = typeof sent === "string" ? sent : (defaultValue ?? "");
  const describedBy = [hint ? `${name}-hint` : null, error ? `${name}-error` : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <select
        id={name}
        name={name}
        key={value}
        defaultValue={value}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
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

export function SubmitButton({
  children,
  pendingLabel,
  tone = "primary",
}: {
  readonly children: ReactNode;
  readonly pendingLabel: string;
  readonly tone?: "primary" | "danger" | "default";
}) {
  const { pending } = useFormStatus();
  const className = tone === "default" ? "button" : `button button-${tone}`;
  return (
    <button type="submit" className={className} disabled={pending} aria-disabled={pending}>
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
