"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ClinicalRoleLabels, ClinicalStaffRoles, LicenseHints, LicenseMaxLength, PhoneMaxLength, SpecialtyMaxLength, type ClinicalProfessional } from "@/core/clinical/staff";
import { DisplayNameMaxLength, MinPasswordLength } from "@/core/identity/domain";
import { Field, FormAlert, SelectField, SubmitButton } from "./form";
import { initialFormState, type FormState } from "./form-state";

type Action = (previous: FormState, form: FormData) => Promise<FormState>;

function ProfileFields({ state, professional }: { readonly state: FormState; readonly professional?: ClinicalProfessional }) {
  return (
    <>
      <Field
        name="licenseNumber"
        label="Cédula profissional"
        state={state}
        required
        maxLength={LicenseMaxLength}
        defaultValue={professional?.licenseNumber ?? ""}
        hint={professional ? LicenseHints[professional.role] : "Nº de inscrição na Ordem dos Médicos ou dos Enfermeiros de Angola, ou da carteira profissional do técnico."}
      />
      <Field name="specialty" label="Especialidade" state={state} maxLength={SpecialtyMaxLength} defaultValue={professional?.specialty ?? ""} placeholder="Medicina do Trabalho" />
      <Field name="phone" label="Telefone" type="tel" state={state} maxLength={PhoneMaxLength} defaultValue={professional?.phone ?? ""} placeholder="+244 9XX XXX XXX" />
    </>
  );
}

/** Registo de um profissional novo: conta, papel clínico e cédula. */
export function RegisterClinicalProfessionalForm({ action }: { readonly action: Action }) {
  const [state, formAction] = useActionState(action, initialFormState);

  return (
    <form action={formAction} className="form" noValidate>
      <FormAlert state={state} />
      <SelectField
        name="role"
        label="Função"
        state={state}
        required
        defaultValue="OCCUPATIONAL_DOCTOR"
        options={ClinicalStaffRoles.map((role) => ({ value: role, label: ClinicalRoleLabels[role] }))}
        hint="Todos pedem, agendam e realizam exames e vêem os dados clínicos. Só o médico emite a ficha de aptidão."
      />
      <Field name="displayName" label="Nome completo" state={state} required maxLength={DisplayNameMaxLength} autoFocus placeholder="Dra. Maria dos Santos" />
      <Field name="email" label="Email" type="email" autoComplete="off" state={state} required />
      <Field
        name="initialPassword"
        label="Palavra-passe inicial"
        type="password"
        autoComplete="new-password"
        state={state}
        required
        revealable
        hint={`Pelo menos ${MinPasswordLength} caracteres. Se a pessoa já tiver conta noutra organização, a palavra-passe dela não muda.`}
      />
      <ProfileFields state={state} />
      <div className="form-actions">
        <SubmitButton pendingLabel="A registar…">Registar profissional</SubmitButton>
        <Link href="/corpo-clinico">Cancelar</Link>
      </div>
    </form>
  );
}

/** Cédula, especialidade e telefone de quem já tem papel clínico. */
export function ProfessionalProfileForm({ action, professional }: { readonly action: Action; readonly professional: ClinicalProfessional }) {
  const [state, formAction] = useActionState(action, initialFormState);

  return (
    <form action={formAction} className="form" noValidate>
      <FormAlert state={state} />
      <input type="hidden" name="userId" value={professional.userId} />
      <ProfileFields state={state} professional={professional} />
      <div className="form-actions">
        <SubmitButton pendingLabel="A guardar…">{professional.registered ? "Guardar alterações" : "Registar cédula"}</SubmitButton>
        <Link href="/corpo-clinico">Cancelar</Link>
      </div>
    </form>
  );
}
