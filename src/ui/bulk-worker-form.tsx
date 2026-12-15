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
          placeholder={"Nome;BI;Género;Data de nascimento;Morada;Função;Telefone;Email;Nº colaborador\nMaria João;005432178LA041;F;17/05/1990;Ingombota, Luanda;Enfermeira;+244 923 000 101;;EMP-0001"}
        />
      </div>

      <div className="bulk-template">
        <div>
          <strong>Modelo de importação</strong>
          <p className="muted">Uma linha por colaborador. Obrigatórios: Nome, BI, Género (M ou F), Data de nascimento (DD/MM/AAAA) e Morada. Opcionais: Função, Telefone, Email e Nº colaborador. As linhas incompletas não são importadas e ficam contadas como falhas.</p>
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
