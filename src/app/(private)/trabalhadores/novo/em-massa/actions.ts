"use server";

import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { validateNewWorker } from "@/core/organization/worker";
import { parseWorkerCsv, WorkerImportMaxRows } from "@/core/organization/worker-import";
import { type FormState } from "@/ui/form-state";
import { text } from "../../../../_lib/form-data";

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

  const workers = parseWorkerCsv(source);
  if (workers.length === 0) {
    return { message: "Não foram encontrados colaboradores na lista." };
  }
  if (workers.length > WorkerImportMaxRows) {
    return { message: `O limite é de ${WorkerImportMaxRows} colaboradores por importação.` };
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
