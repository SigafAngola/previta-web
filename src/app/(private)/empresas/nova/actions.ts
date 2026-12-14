"use server";

import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { text } from "../../../_lib/form-data";
import { redirectOnAuthError } from "../../../_lib/session";

export async function createCompanyAction(_previous: FormState, form: FormData): Promise<FormState> {
  const values = {
    name: text(form, "name"),
    taxNumber: text(form, "taxNumber"),
    email: text(form, "email"),
    phone: text(form, "phone"),
    address: text(form, "address"),
    contactName: text(form, "contactName"),
    employeeLimit: text(form, "employeeLimit"),
  };
  const file = form.get("logo");
  const logo = file instanceof Blob && file.size > 0 ? file : null;
  const result = await container().createCompany({ ...values, logo });

  if (!result.ok) {
    redirectOnAuthError(result.error);
    // O ficheiro não volta ao formulário (um input de ficheiro não aceita valor): só os campos de texto.
    return formStateFrom(result.error, values);
  }
  redirect(`/empresas/${result.value.id}?criada=1`);
}
