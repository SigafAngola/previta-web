"use server";

import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { list, text, version } from "../../../_lib/form-data";
import { redirectOnAuthError } from "../../../_lib/session";

export async function changeMemberAccessAction(_previous: FormState, form: FormData): Promise<FormState> {
  const membershipId = text(form, "membershipId");
  const access = { roles: list(form, "roles"), companyScope: list(form, "companyScope") };
  const result = await container().changeMemberAccess(membershipId, access, version(form));

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, access);
  }
  redirect(`/membros/${encodeURIComponent(membershipId)}?alterado=1`);
}

export async function revokeMemberAction(_previous: FormState, form: FormData): Promise<FormState> {
  const result = await container().revokeMember(text(form, "membershipId"), version(form));

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error);
  }
  redirect("/membros?revogado=1");
}
