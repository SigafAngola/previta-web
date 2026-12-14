"use server";

import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { text } from "../../../_lib/form-data";
import { redirectOnAuthError } from "../../../_lib/session";

export async function setPriceAction(_previous: FormState, form: FormData): Promise<FormState> {
  const input = { annualAdhesionFee: text(form, "annualAdhesionFee"), pricePerEmployee: text(form, "pricePerEmployee"), notes: text(form, "notes") };
  const result = await container().setPrice(input);

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, input);
  }
  redirect("/plataforma/precos?definida=1");
}
