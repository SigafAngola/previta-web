"use server";

import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { text } from "../../../_lib/form-data";
import { redirectOnAuthError } from "../../../_lib/session";

export async function createCompanyAction(_previous: FormState, form: FormData): Promise<FormState> {
  const input = { name: text(form, "name"), taxNumber: text(form, "taxNumber") };
  const result = await container().createCompany(input);

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, input);
  }
  redirect(`/empresas/${result.value.id}?criada=1`);
}
