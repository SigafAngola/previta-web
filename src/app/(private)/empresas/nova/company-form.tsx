"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import {
  CompanyAddressMaxLength,
  CompanyContactNameMaxLength,
  CompanyNameMaxLength,
  CompanyPhoneMaxLength,
  MaxEmployeeLimit,
} from "@/core/organization/company";
import { Field, FormAlert, SubmitButton } from "@/ui/form";
import { initialFormState } from "@/ui/form-state";
import type { AngolaIdentityRecord } from "@/core/identity/angola-identity";
import { IdentityLookupButton } from "@/ui/identity-lookup-button";
import { createCompanyAction } from "./actions";
import { lookupCompanyIdentityAction } from "../../../_lib/angola-identity-actions";

/**
 * Registo de empresa cliente: dados, contactos, colaboradores contratados e logótipo. A API emite a adesão anual
 * com os preços em vigor. O email de boas-vindas segue para o email indicado quando a licença activar a empresa.
 */
export function CompanyForm() {
  const [state, action] = useActionState(createCompanyAction, initialFormState);
  const [values, setValues] = useState({ name: "", taxNumber: "", email: "", phone: "", address: "", contactName: "" });
  const setField = (field: keyof typeof values, value: string) => setValues((current) => ({ ...current, [field]: value }));
  const applyIdentity = (identity: AngolaIdentityRecord) => {
    setValues((current) => ({
      name: identity.companyName ?? identity.name ?? current.name,
      taxNumber: identity.nif ?? current.taxNumber,
      email: identity.email ?? current.email,
      phone: identity.phone ?? current.phone,
      address: identity.address ?? current.address,
      contactName: identity.ownerName ?? current.contactName,
    }));
  };

  return (
    <form action={action} className="form company-registration-form" noValidate>
      <FormAlert state={state} />
      <Field name="name" label="Nome" state={state} required maxLength={CompanyNameMaxLength} autoFocus value={values.name} onChange={(event) => setField("name", event.target.value)} />
      <Field name="taxNumber" label="NIF" state={state} required maxLength={20} hint="De 5 a 20 letras ou dígitos, sem espaços." value={values.taxNumber} onChange={(event) => setField("taxNumber", event.target.value)} />
      <IdentityLookupButton identifier={values.taxNumber} label="Consultar NIF e preencher dados" action={lookupCompanyIdentityAction} onFound={applyIdentity} />
      <Field name="email" label="Email da empresa" type="email" state={state} required maxLength={254} hint="Recebe o email de boas-vindas quando a licença da empresa for activada." value={values.email} onChange={(event) => setField("email", event.target.value)} />
      <Field name="phone" label="Telefone" type="tel" state={state} required maxLength={CompanyPhoneMaxLength} value={values.phone} onChange={(event) => setField("phone", event.target.value)} />
      <Field name="address" label="Morada" state={state} maxLength={CompanyAddressMaxLength} hint="Opcional." value={values.address} onChange={(event) => setField("address", event.target.value)} />
      <Field name="contactName" label="Pessoa responsável" state={state} maxLength={CompanyContactNameMaxLength} hint="Opcional." value={values.contactName} onChange={(event) => setField("contactName", event.target.value)} />
      <Field
        name="employeeLimit"
        label="Colaboradores contratados"
        type="number"
        state={state}
        required
        min={1}
        max={MaxEmployeeLimit}
        step={1}
        inputMode="numeric"
        hint="Limite da adesão anual (adesão + colaboradores × valor por colaborador). Depois só a equipa PREVITA o aumenta."
      />
      <Field name="logo" label="Logótipo" type="file" state={state} required accept="image/png,image/jpeg,image/webp" hint="PNG, JPEG ou WebP, até 1 MB." />
      <div className="form-actions">
        <SubmitButton pendingLabel="A registar…">Registar empresa</SubmitButton>
        <Link href="/empresas">Cancelar</Link>
      </div>
    </form>
  );
}
