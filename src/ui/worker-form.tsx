"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  GenderLabels,
  Genders,
  luandaToday,
  WorkerAddressMaxLength,
  WorkerDocumentMaxLength,
  WorkerEmailMaxLength,
  WorkerEmployeeNumberMaxLength,
  WorkerFullNameMaxLength,
  WorkerJobTitleMaxLength,
  WorkerMaximumAge,
  WorkerMinimumAge,
  WorkerPhoneMaxLength,
  type WorkerDetails,
} from "@/core/organization/worker";
import { parseBirthDate } from "@/core/organization/worker-import";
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
  readonly values?: WorkerDetails;
  readonly submitLabel: string;
  readonly cancelHref?: string;
}

/** Limites da data de nascimento: entre 14 e 100 anos. */
function birthDateBounds() {
  const today = luandaToday();
  const year = Number(today.slice(0, 4));
  return { max: `${year - WorkerMinimumAge}${today.slice(4)}`, min: `${year - WorkerMaximumAge}${today.slice(4)}` };
}

/** Admissão (com a empresa) ou edição de um trabalhador. */
export function WorkerForm({ action, lookupAction, companies, companyId, hidden = {}, values, submitLabel, cancelHref }: WorkerFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);
  const [documentNumber, setDocumentNumber] = useState(values?.documentNumber ?? "");
  const [fullName, setFullName] = useState(values?.fullName ?? "");
  const [birthDate, setBirthDate] = useState(values?.birthDate ?? "");
  const [address, setAddress] = useState(values?.address ?? "");
  const [phone, setPhone] = useState(values?.phone ?? "");
  const [email, setEmail] = useState(values?.email ?? "");
  const [identity, setIdentity] = useState<AngolaIdentityRecord | null>(null);
  const bounds = birthDateBounds();

  const applyIdentity = (record: AngolaIdentityRecord) => {
    setIdentity(record);
    setDocumentNumber(record.nif ?? documentNumber);
    setFullName(record.name ?? fullName);
    if (record.birthDate) setBirthDate(parseBirthDate(record.birthDate));
    if (record.address) setAddress(record.address);
    if (record.phone) setPhone(record.phone);
    if (record.email) setEmail(record.email);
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
          <li>Obrigatórios: nome, BI, género, data de nascimento e morada.</li>
          <li>O BI não se repete na organização; o número de colaborador não se repete na empresa.</li>
          {companies && <li>Seleccione a empresa e confirme os dados antes de guardar.</li>}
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

      <h3 className="worker-form-section">Identificação</h3>
      <div className="worker-form-grid">
        <Field
          name="documentNumber"
          label="Nº do BI"
          state={state}
          required
          maxLength={WorkerDocumentMaxLength}
          value={documentNumber}
          onChange={(event) => {
            setDocumentNumber(event.target.value);
            setIdentity(null);
          }}
          placeholder="Ex.: 005432178LA041"
          hint="Bilhete de identidade (ou passaporte, para estrangeiros)."
        />
        {companies && lookupAction && (
          <IdentityLookupButton identifier={documentNumber} label="Consultar BI e preencher dados" action={lookupAction} onFound={applyIdentity} />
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
        <SelectField
          name="gender"
          label="Género"
          state={state}
          required
          placeholder="Escolha o género"
          defaultValue={values?.gender ?? ""}
          options={Genders.map((g) => ({ value: g, label: GenderLabels[g] }))}
        />
        <Field
          name="birthDate"
          label="Data de nascimento"
          type="date"
          state={state}
          required
          value={birthDate}
          onChange={(event) => setBirthDate(event.target.value)}
          hint={`Entre ${WorkerMinimumAge} e ${WorkerMaximumAge} anos (${bounds.min.slice(0, 4)}–${bounds.max.slice(0, 4)}).`}
        />
      </div>

      <h3 className="worker-form-section">Contactos</h3>
      <div className="worker-form-grid">
        <div className="worker-full-row">
          <Field
            name="address"
            label="Morada"
            state={state}
            required
            maxLength={WorkerAddressMaxLength}
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            placeholder="Rua, bairro, município, província"
          />
        </div>
        <Field
          name="phone"
          label="Telefone"
          type="tel"
          state={state}
          maxLength={WorkerPhoneMaxLength}
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="+244 9XX XXX XXX"
        />
        <Field
          name="email"
          label="Email"
          type="email"
          state={state}
          maxLength={WorkerEmailMaxLength}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="nome@empresa.co.ao"
        />
      </div>

      <h3 className="worker-form-section">Na empresa</h3>
      <div className="worker-form-grid">
        <Field
          name="employeeNumber"
          label="Nº do colaborador"
          state={state}
          maxLength={WorkerEmployeeNumberMaxLength}
          defaultValue={values?.employeeNumber ?? ""}
          placeholder="Ex.: EMP-0001"
          hint="Número interno na empresa. Opcional."
        />
        <Field
          name="jobTitle"
          label="Função / Cargo"
          state={state}
          maxLength={WorkerJobTitleMaxLength}
          defaultValue={values?.jobTitle ?? ""}
          placeholder="Ex.: Operador de máquinas"
        />
      </div>

      {identity && (
        <section className="identity-preview" aria-label="Dados devolvidos pelo serviço de identificação">
          <strong>Dados preenchidos a partir do serviço de identificação</strong>
          <p>Confirme a data de nascimento, a morada e os contactos antes de guardar.</p>
        </section>
      )}
      <div className="form-actions">
        <SubmitButton pendingLabel="A guardar…">{submitLabel}</SubmitButton>
        {cancelHref && <Link href={cancelHref}>Cancelar</Link>}
      </div>
    </form>
  );
}
