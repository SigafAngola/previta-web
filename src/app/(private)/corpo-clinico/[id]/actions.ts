"use server";

import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { text } from "../../../_lib/form-data";
import { redirectOnAuthError } from "../../../_lib/session";

export async function updateProfessionalProfileAction(_previous: FormState, form: FormData): Promise<FormState> {
  const userId = text(form, "userId");
  const profile = { licenseNumber: text(form, "licenseNumber"), specialty: text(form, "specialty"), phone: text(form, "phone") };
  const result = await container().updateProfessionalProfile(userId, profile);

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, profile);
  }
  redirect(`/corpo-clinico/${encodeURIComponent(userId)}?guardado=1`);
}
