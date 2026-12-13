"use server";

import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { memberFrom, memberValues } from "../../../_lib/member-input";
import { redirectOnAuthError } from "../../../_lib/session";

export async function addMemberAction(_previous: FormState, form: FormData): Promise<FormState> {
  const member = memberFrom(form);
  const result = await container().addMember(member);

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, memberValues(member));
  }
  redirect("/membros?adicionado=1");
}
