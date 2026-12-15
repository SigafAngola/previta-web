"use client";

import { useActionState, useId, useState, useTransition, type MouseEvent } from "react";
import { ReportMaxEmails, ReportMessageMaxLength, type ReportKind, type ReportRecipient, type ReportSent } from "@/core/reports/report";
import { fieldError, initialFormState, type FormState } from "./form-state";
import { MailIcon } from "./icons";

/** Resultado do envio: os erros de um formulário ou para quem o relatório seguiu. */
export interface ReportSendState extends FormState {
  readonly sent?: ReportSent;
}

interface ReportSendProps {
  readonly action: (previous: ReportSendState, form: FormData) => Promise<ReportSendState>;
  readonly report: ReportKind;
}

const recipients: readonly { readonly value: ReportRecipient; readonly label: string; readonly detail: string }[] = [
  { value: "Me", label: "O meu email", detail: "Recebe-o na sua caixa de correio." },
  { value: "Company", label: "Email da empresa", detail: "O email de contacto da empresa escolhida acima." },
  { value: "Custom", label: "Outro email", detail: `Até ${ReportMaxEmails}, separados por vírgulas.` },
];

/** Filtros da exportação que podem ter erro; mostram-se aqui porque os campos estão no formulário de cima. */
const filterFields = ["companyId", "from", "to", "status"] as const;

/**
 * Envio do relatório por email, como alternativa a descarregar. Fica dentro do formulário de exportação e usa os
 * mesmos filtros (empresa, período, estado); os campos daqui não têm `name`, para não irem no link do download.
 */
export function ReportSend({ action, report }: ReportSendProps) {
  const [state, send, sending] = useActionState(action, initialFormState as ReportSendState);
  const [, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [recipient, setRecipient] = useState<ReportRecipient>("Me");
  const [emails, setEmails] = useState("");
  const [message, setMessage] = useState("");
  const id = useId();

  function submit(event: MouseEvent<HTMLButtonElement>) {
    const form = event.currentTarget.form;
    if (!form) {
      return;
    }
    const data = new FormData(form);
    data.set("report", report);
    data.set("recipient", recipient);
    data.set("emails", recipient === "Custom" ? emails : "");
    data.set("message", message);
    startTransition(() => send(data));
  }

  if (!open) {
    return (
      <button type="button" className="button" onClick={() => setOpen(true)}>
        <MailIcon />
        Enviar por email
      </button>
    );
  }

  const filterErrors = filterFields.map((field) => fieldError(state, field)).filter((error): error is string => error !== undefined);
  const emailsError = fieldError(state, "emails");
  const messageError = fieldError(state, "message");

  return (
    <fieldset className="report-send" aria-describedby={`${id}-status`}>
      <legend>Enviar por email</legend>
      <p className="field-hint">O CSV segue em anexo, com os filtros escolhidos acima. Não precisa de o descarregar.</p>

      <div className="choices" role="radiogroup" aria-label="Para quem enviar">
        {recipients.map((option) => (
          <label key={option.value} className="choice">
            <input type="radio" name={`${id}-recipient`} checked={recipient === option.value} onChange={() => setRecipient(option.value)} />
            <span>
              {option.label}
              <small>{option.detail}</small>
            </span>
          </label>
        ))}
      </div>

      {recipient === "Custom" && (
        <div className="field">
          <label htmlFor={`${id}-emails`}>Emails que recebem</label>
          <input
            id={`${id}-emails`}
            type="text"
            inputMode="email"
            autoComplete="email"
            placeholder="rh@empresa.co.ao, director@empresa.co.ao"
            value={emails}
            onChange={(event) => setEmails(event.target.value)}
            aria-invalid={emailsError ? true : undefined}
            aria-describedby={emailsError ? `${id}-emails-error` : undefined}
          />
          {emailsError && (
            <p className="field-error" id={`${id}-emails-error`}>
              {emailsError}
            </p>
          )}
        </div>
      )}

      <div className="field">
        <label htmlFor={`${id}-message`}>Mensagem (opcional)</label>
        <textarea
          id={`${id}-message`}
          rows={3}
          maxLength={ReportMessageMaxLength}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          aria-invalid={messageError ? true : undefined}
        />
        {messageError && <p className="field-error">{messageError}</p>}
      </div>

      <div id={`${id}-status`} aria-live="polite">
        {state.sent ? (
          <div className="alert alert-success" role="status">
            <p>
              <strong>Relatório enviado</strong> para {state.sent.sentTo.join(", ")} ({state.sent.rows === 1 ? "1 linha" : `${state.sent.rows} linhas`}).
            </p>
          </div>
        ) : state.message ? (
          <div className="alert alert-error" role="alert">
            <p>{filterErrors[0] ?? (emailsError || messageError ? "Corrija os campos assinalados." : state.message)}</p>
            {state.traceId && <p className="alert-trace">Referência: {state.traceId}</p>}
          </div>
        ) : null}
      </div>

      <div className="report-send-actions">
        <button type="button" className="button button-primary" onClick={submit} disabled={sending} aria-busy={sending}>
          <MailIcon />
          {sending ? "A enviar…" : "Enviar relatório"}
        </button>
        <button type="button" className="button" onClick={() => setOpen(false)} disabled={sending}>
          Fechar
        </button>
      </div>
    </fieldset>
  );
}
