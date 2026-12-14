"use server";

import { notFound, redirect } from "next/navigation";
import { loadConfig } from "@/composition/config";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { text } from "../../_lib/form-data";

export async function registerAction(_previous: FormState, form: FormData): Promise<FormState> {
  // A Server Action também é um endpoint público: com o registo desligado recusa, mesmo chamada sem a página.
  if (!loadConfig().publicRegistration) {
    notFound();
  }

  const input = {
    organizationName: text(form, "organizationName"),
    displayName: text(form, "displayName"),
    email: text(form, "email"),
    password: text(form, "password"),
    confirmation: text(form, "confirmation"),
  };
  const result = await container().register(input);

  if (!result.ok) {
    // As palavras-passe nunca voltam para o browser.
    return formStateFrom(result.error, { organizationName: input.organizationName, displayName: input.displayName, email: input.email });
  }
  redirect("/?bemvindo=1");
}
