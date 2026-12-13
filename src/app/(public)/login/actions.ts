"use server";

import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { text } from "../../_lib/form-data";
import { safeNextPath } from "../../_lib/session";

export async function loginAction(_previous: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email");
  const result = await container().login(email, text(form, "password"));

  if (!result.ok) {
    // A password nunca volta para o browser.
    return formStateFrom(result.error, { email });
  }

  if (result.value.next === "choose-tenant") {
    redirect("/organizacao");
  }
  redirect(safeNextPath(text(form, "next")) ?? "/");
}
