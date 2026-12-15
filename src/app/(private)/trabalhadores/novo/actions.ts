"use server";

import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { text } from "../../../_lib/form-data";
import { redirectOnAuthError } from "../../../_lib/session";
import { workerDetailsFrom } from "../../../_lib/worker-input";

export async function createWorkerAction(_previous: FormState, form: FormData): Promise<FormState> {
  const input = { companyId: text(form, "companyId"), ...workerDetailsFrom(form) };
  const result = await container().createWorker(input);

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, input);
  }
  redirect(`/trabalhadores/${encodeURIComponent(result.value.id)}?admitido=1`);
}
