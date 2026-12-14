"use client";

import { useActionState } from "react";
import { FormAlert, SubmitButton } from "./form";
import { initialFormState, type FormState } from "./form-state";

export function ApproveLicenseForm({
  action,
  licenseId,
  companyId,
  version,
}: {
  readonly action: (previous: FormState, form: FormData) => Promise<FormState>;
  readonly licenseId: string;
  readonly companyId?: string;
  readonly version: number;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="license-review-form">
      <FormAlert state={state} />
      <input type="hidden" name="licenseId" value={licenseId} />
      <input type="hidden" name="companyId" value={companyId ?? ""} />
      <input type="hidden" name="version" value={String(version)} />
      <div className="field"><label htmlFor={`validFrom-${licenseId}`}>Válida desde</label><input id={`validFrom-${licenseId}`} name="validFrom" type="date" required /></div>
      <div className="field"><label htmlFor={`validUntil-${licenseId}`}>Válida até</label><input id={`validUntil-${licenseId}`} name="validUntil" type="date" required /></div>
      <SubmitButton pendingLabel="A aprovar…">Aprovar</SubmitButton>
    </form>
  );
}

export function RejectLicenseForm({
  action,
  licenseId,
  companyId,
  version,
}: {
  readonly action: (previous: FormState, form: FormData) => Promise<FormState>;
  readonly licenseId: string;
  readonly companyId?: string;
  readonly version: number;
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="license-review-form">
      <FormAlert state={state} />
      <input type="hidden" name="licenseId" value={licenseId} />
      <input type="hidden" name="companyId" value={companyId ?? ""} />
      <input type="hidden" name="version" value={String(version)} />
      <div className="field"><label htmlFor={`reason-${licenseId}`}>Motivo</label><input id={`reason-${licenseId}`} name="reason" type="text" maxLength={500} required /></div>
      <SubmitButton pendingLabel="A rejeitar…" tone="danger">Rejeitar</SubmitButton>
    </form>
  );
}
