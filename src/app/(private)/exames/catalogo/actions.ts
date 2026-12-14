"use server";

import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { text, version } from "../../../_lib/form-data";
import { redirectOnAuthError } from "../../../_lib/session";

export async function createExamTypeAction(_previous: FormState, form: FormData): Promise<FormState> {
  const name = text(form, "name");
  const category = text(form, "category");
  const result = await container().createExamType({ name, category });
  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, { name, category });
  }
  redirect("/exames/catalogo?criado=1");
}

export async function setExamTypeActiveAction(_previous: FormState, form: FormData): Promise<FormState> {
  const examTypeId = text(form, "examTypeId");
  const active = text(form, "active") === "true";
  const result = await container().setExamTypeActive(examTypeId, active, version(form));
  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error);
  }
  redirect(`/exames/catalogo?${active ? "activado" : "desactivado"}=1`);
}

export async function loadDefaultExamTypesAction(previous: FormState, form: FormData): Promise<FormState> {
  void previous;
  void form;
  const result = await container().loadDefaultExamTypes();
  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error);
  }
  redirect(`/exames/catalogo?padroes=${result.value}`);
}
