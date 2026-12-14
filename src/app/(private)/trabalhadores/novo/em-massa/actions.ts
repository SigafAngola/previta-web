"use server";

import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { type NewWorker, validateNewWorker } from "@/core/organization/worker";
import { type FormState } from "@/ui/form-state";
import { text } from "../../../../_lib/form-data";

function parseCsv(source: string): NewWorker[] {
  const clean = source.replace(/^\uFEFF/, "").trim();
  if (!clean) return [];

  const firstLine = clean.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = firstLine.includes(";") ? ";" : firstLine.includes("\t") ? "\t" : ",";

  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < clean.length; i += 1) {
    const char = clean[i];
    if (char === '"') {
      if (quoted && clean[i + 1] === '"') {
        field += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === delimiter && !quoted) {
      row.push(field.trim());
      field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && clean[i + 1] === "\n") i += 1;
      row.push(field.trim());
      if (row.some((value) => value)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  row.push(field.trim());
  if (row.some((value) => value)) rows.push(row);
  if (rows.length === 0) return [];

  const first = rows[0].map((value) => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
  const hasHeader = first.some((value) => ["nome", "full name", "fullname", "name", "documento", "document number", "função", "funcao", "job title"].includes(value));
  const data = hasHeader ? rows.slice(1) : rows;
  const indexes = hasHeader
    ? {
        name: first.findIndex((value) => ["nome", "full name", "fullname", "name"].includes(value)),
        document: first.findIndex((value) => ["documento", "document number"].includes(value)),
        job: first.findIndex((value) => ["função", "funcao", "job title"].includes(value)),
      }
    : { name: 0, document: 1, job: 2 };

  return data.slice(0, 500).map((values) => ({
    companyId: "",
    fullName: values[indexes.name >= 0 ? indexes.name : 0] ?? "",
    documentNumber: indexes.document >= 0 ? (values[indexes.document] ?? "") : "",
    jobTitle: indexes.job >= 0 ? (values[indexes.job] ?? "") : "",
  }));
}

export async function importWorkersAction(_previous: FormState, form: FormData): Promise<FormState> {
  const companyId = text(form, "companyId");
  const file = form.get("file");
  let source = text(form, "rows");

  if (file instanceof File && file.size > 0) {
    if (file.size > 1_000_000) {
      return { message: "O ficheiro excede 1 MB. Reduza a lista e tente novamente.", values: { companyId } };
    }
    source = await file.text();
  }

  if (!companyId) {
    return { message: "Escolha a empresa.", fieldErrors: { companyId: ["Escolha a empresa."] } };
  }
  if (!source.trim()) {
    return { message: "Carregue um ficheiro CSV ou cole os dados." };
  }

  const workers = parseCsv(source);
  if (workers.length === 0) {
    return { message: "Não foram encontrados colaboradores na lista." };
  }

  let imported = 0;
  let failed = 0;
  for (const worker of workers) {
    if (validateNewWorker({ ...worker, companyId })) {
      failed += 1;
      continue;
    }
    const result = await container().createWorker({ ...worker, companyId });
    if (result.ok) imported += 1;
    else failed += 1;
  }

  if (imported === 0) {
    return {
      message: `Não foi possível importar nenhum colaborador. Verifique os dados${failed ? ` (${failed} linha${failed === 1 ? "" : "s"} inválida${failed === 1 ? "" : "s"})` : ""}.`,
      values: { companyId },
    };
  }

  redirect(`/trabalhadores?importados=${imported}${failed ? `&falhas=${failed}` : ""}`);
}
