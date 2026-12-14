"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { WorkerDocumentMaxLength, WorkerFullNameMaxLength, WorkerJobTitleMaxLength } from "@/core/organization/worker";
import type { AngolaIdentityLookupResult, AngolaIdentityRecord } from "@/core/identity/angola-identity";
import { Field, FormAlert, SelectField, SubmitButton } from "./form";
import { initialFormState, type FormState } from "./form-state";
import { IdentityLookupButton } from "./identity-lookup-button";

interface WorkerFormProps {
  readonly action: (previous: FormState, form: FormData) => Promise<FormState>;
  readonly lookupAction?: (identifier: string) => Promise<AngolaIdentityLookupResult>;
  /** Na admissão: empresas onde quem regista pode admitir, já com as vagas no texto. */
  readonly companies?: readonly { readonly value: string; readonly label: string }[];
  readonly companyId?: string;
  /** Na edição: identificador, versão (If-Match) e valores actuais. */
  readonly hidden?: Readonly<Record<string, string>>;
  readonly values?: { readonly fullName: string; readonly documentNumber: string; readonly jobTitle: string };
  readonly submitLabel: string;
  readonly cancelHref?: string;
}

/** Admissão (com a empresa) ou edição de um trabalhador. */
export function WorkerForm({ action, lookupAction, companies, companyId, hidden = {}, values, submitLabel, cancelHref }: WorkerFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);
  const [documentNumber, setDocumentNumber] = useState(values?.documentNumber ?? "");
  const [fullName, setFullName] = useState(values?.fullName ?? "");
  const [identity, setIdentity] = useState<AngolaIdentityRecord | null>(null);

  const applyIdentity = (record: AngolaIdentityRecord) => {
    setIdentity(record);
    setDocumentNumber(record.nif ?? documentNumber);
    setFullName(record.name ?? fullName);
  };

  return (
    <form action={formAction} className="form worker-registration-form" noValidate>
      <FormAlert state={state} />
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <div className="worker-form-heading">
        <div>
          <h2>Dados do colaborador</h2>
          <p>Preencha os campos necessários para concluir o cadastro.</p>
        </div>
      </div>

      <div className="worker-info-box">
        <strong>Informações importantes</strong>
        <ul>
          <li>Campos marcados com <b>*</b> são obrigatórios.</li>
          <li>O documento não pode repetir-se na organização.</li>
          <li>Seleccione a empresa e confirme os dados antes de guardar.</li>
        </ul>
      </div>

      {companies && (
        <div className="worker-form-grid">
          <SelectField
            name="companyId"
            label="Empresa"
            state={state}
            options={companies}
            placeholder="Escolha a empresa"
            defaultValue={companyId}
            required
            hint="Cada empresa só admite trabalhadores até ao limite definido pelo administrador."
          />
        </div>
      )}

      <div className="worker-form-grid">
        <Field
          name="documentNumber"
          label="BI / Passaporte"
          state={state}
          maxLength={WorkerDocumentMaxLength}
          value={documentNumber}
          onChange={(event) => {
            setDocumentNumber(event.target.value);
            setIdentity(null);
          }}
          placeholder="Nº do documento"
          hint="BI ou passaporte."
        />
        {companies && lookupAction && (
          <IdentityLookupButton
            identifier={documentNumber}
            label="Consultar BI e preencher nome"
            action={lookupAction}
            onFound={applyIdentity}
          />
        )}
        <Field
          name="fullName"
          label="Nome completo"
          state={state}
          required
          maxLength={WorkerFullNameMaxLength}
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          placeholder="Nome completo"
          autoFocus={!companies}
        />
        <div className="field worker-full-row">
          <label htmlFor="jobTitle">Função / Cargo</label>
          <input
            id="jobTitle"
            name="jobTitle"
            type="text"
            maxLength={WorkerJobTitleMaxLength}
            defaultValue={values?.jobTitle}
            placeholder="Seleccione o cargo"
          />
        </div>
      </div>
      {identity && (
        <section className="identity-preview" aria-label="Dados devolvidos pelo serviço de identificação">
          <strong>Dados encontrados no serviço de identificação</strong>
          <dl className="details">
            {identity.birthDate && <><dt>Data de nascimento</dt><dd>{identity.birthDate}</dd></>}
            {identity.phone && <><dt>Telefone</dt><dd>{identity.phone}</dd></>}
            {identity.email && <><dt>Email</dt><dd>{identity.email}</dd></>}
            {identity.address && <><dt>Morada</dt><dd>{identity.address}</dd></>}
          </dl>
          <p>O cadastro de trabalhador disponível na API guarda apenas nome, documento e função. Os restantes dados são apresentados para conferência e não serão guardados no perfil.</p>
        </section>
      )}
      <div className="form-actions">
        <SubmitButton pendingLabel="A guardar…">{submitLabel}</SubmitButton>
        {cancelHref && <Link href={cancelHref}>Cancelar</Link>}
      </div>
    </form>
  );
}
