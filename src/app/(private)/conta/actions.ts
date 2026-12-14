"use server";

import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { text } from "../../_lib/form-data";
import { redirectOnAuthError } from "../../_lib/session";

export async function changePasswordAction(_previous: FormState, form: FormData): Promise<FormState> {
  const result = await container().changePassword({
    currentPassword: text(form, "currentPassword"),
    newPassword: text(form, "newPassword"),
    confirmation: text(form, "confirmation"),
  });

  if (!result.ok) {
    redirectOnAuthError(result.error);
    // Nunca devolve passwords ao formulário.
    return formStateFrom(result.error);
  }
  redirect("/conta?password=1");
}
