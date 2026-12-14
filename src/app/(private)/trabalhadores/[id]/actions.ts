"use server";

import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { text, version } from "../../../_lib/form-data";
import { redirectOnAuthError } from "../../../_lib/session";

const workerPath = (id: string) => `/trabalhadores/${encodeURIComponent(id)}`;

export async function updateWorkerAction(_previous: FormState, form: FormData): Promise<FormState> {
  const workerId = text(form, "workerId");
  const input = { fullName: text(form, "fullName"), documentNumber: text(form, "documentNumber"), jobTitle: text(form, "jobTitle") };
  const result = await container().updateWorker(workerId, input, version(form));

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, input);
  }
  redirect(`${workerPath(workerId)}?alterado=1`);
}

/** Desactiva ou reactiva, conforme o campo "active". */
export async function setWorkerActiveAction(_previous: FormState, form: FormData): Promise<FormState> {
  const workerId = text(form, "workerId");
  const active = text(form, "active") === "true";
  const result = await container().setWorkerActive(workerId, active, version(form));

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error);
  }
  redirect(`${workerPath(workerId)}?${active ? "reactivado" : "desactivado"}=1`);
}
