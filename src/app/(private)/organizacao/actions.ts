"use server";

import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { text, version } from "../../_lib/form-data";
import { redirectOnAuthError } from "../../_lib/session";

export async function renameOrganizationAction(_previous: FormState, form: FormData): Promise<FormState> {
  const name = text(form, "name");
  const result = await container().renameOrganization(name, version(form));

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, { name });
  }
  redirect("/organizacao?alterada=1");
}
