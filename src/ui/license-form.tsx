"use client";

import { useActionState } from "react";
import { FormAlert, SubmitButton } from "./form";
import { initialFormState, type FormState } from "./form-state";

export function SubmitLicenseForm({
  action,
  companyId,
  companies,
}: {
  readonly action: (previous: FormState, form: FormData) => Promise<FormState>;
  readonly companyId?: string;
  readonly companies: readonly { readonly value: string; readonly label: string }[];
}) {
  const [state, formAction] = useActionState(action, initialFormState);
  return (
    <form action={formAction} className="license-submit-form">
      <FormAlert state={state} />
      <div className="field">
        <label htmlFor="companyId">Licença para</label>
        <select id="companyId" name="companyId" defaultValue={companyId ?? ""}>
          <option value="">Organização inteira</option>
          {companies.map((company) => (
            <option key={company.value} value={company.value}>{company.label}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="proof">Comprovativo de pagamento</label>
        <input id="proof" name="proof" type="file" accept=".pdf,image/*" required />
        <p className="field-hint">PDF ou imagem, até 10 MB.</p>
      </div>
      <div className="form-actions">
        <SubmitButton pendingLabel="A submeter…">Submeter comprovativo</SubmitButton>
      </div>
    </form>
  );
}
