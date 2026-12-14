"use server";

import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { text } from "../../../_lib/form-data";
import { redirectOnAuthError } from "../../../_lib/session";

export async function registerClinicalProfessionalAction(_previous: FormState, form: FormData): Promise<FormState> {
  const input = {
    role: text(form, "role"),
    displayName: text(form, "displayName"),
    email: text(form, "email"),
    initialPassword: text(form, "initialPassword"),
    licenseNumber: text(form, "licenseNumber"),
    specialty: text(form, "specialty"),
    phone: text(form, "phone"),
  };
  const result = await container().registerClinicalProfessional(input);

  if (!result.ok) {
    redirectOnAuthError(result.error);
    // A palavra-passe nunca volta ao formulário.
    return formStateFrom(result.error, {
      role: input.role,
      displayName: input.displayName,
      email: input.email,
      licenseNumber: input.licenseNumber,
      specialty: input.specialty,
      phone: input.phone,
    });
  }
  redirect("/corpo-clinico?registado=1");
}
