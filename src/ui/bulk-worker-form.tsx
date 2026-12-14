"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormAlert, SubmitButton } from "./form";
import { initialFormState, type FormState } from "./form-state";
import { UploadIcon } from "./icons";

interface BulkWorkerFormProps {
  readonly action: (previous: FormState, form: FormData) => Promise<FormState>;
  readonly companies: readonly { readonly value: string; readonly label: string }[];
  readonly companyId?: string;
}

export function BulkWorkerForm({ action, companies, companyId }: BulkWorkerFormProps) {
  const [state, formAction] = useActionState(action, initialFormState);

  return (
    <form action={formAction} className="bulk-worker-form">
      <FormAlert state={state} />
      <div className="field">
        <label htmlFor="companyId">Empresa</label>
        <select id="companyId" name="companyId" defaultValue={companyId ?? ""} required>
          <option value="">Escolha a empresa</option>
          {companies.map((company) => (
            <option key={company.value} value={company.value}>
              {company.label}
            </option>
          ))}
        </select>
        <p className="field-hint">Todos os colaboradores do ficheiro serão registados nesta empresa.</p>
      </div>

      <div className="bulk-upload">
        <span className="bulk-upload-icon" aria-hidden="true"><UploadIcon /></span>
        <div>
          <strong>Carregue uma lista de colaboradores</strong>
          <p className="muted">Descarregue o modelo, preencha-o no Excel e carregue aqui o ficheiro guardado como CSV.</p>
        </div>
        <input id="file" name="file" type="file" accept=".csv,text/csv" />
      </div>

      <div className="field">
        <label htmlFor="rows">Ou cole os dados em CSV</label>
        <textarea
          id="rows"
          name="rows"
          rows={8}
          placeholder={"Nome;Documento;Função\nMaria João;BI123456;Enfermeira\nJoão Silva;BI789012;Técnico"}
        />
      </div>

      <div className="bulk-template">
        <div>
          <strong>Modelo de importação</strong>
          <p className="muted">Preencha uma linha por colaborador. Nome é obrigatório; Documento e Função são opcionais. Depois carregue o CSV preenchido acima.</p>
        </div>
        <a className="button" href="/modelos/modelo-colaboradores.csv" download="modelo-colaboradores.csv">
          Descarregar modelo
        </a>
      </div>

      <div className="form-actions">
        <SubmitButton pendingLabel="A importar…">Importar colaboradores</SubmitButton>
        <Link href="/trabalhadores">Cancelar</Link>
      </div>
    </form>
  );
}
