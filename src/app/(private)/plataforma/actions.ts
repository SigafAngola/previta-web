"use server";

import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { text } from "../../_lib/form-data";
import { memberFrom, memberValues } from "../../_lib/member-input";
import { redirectOnAuthError } from "../../_lib/session";

export async function createTenantAction(_previous: FormState, form: FormData): Promise<FormState> {
  const input = { name: text(form, "name"), code: text(form, "code") };
  const result = await container().createTenant(input);

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, input);
  }
  redirect(`/plataforma/organizacoes/${result.value.id}?criada=1`);
}

export async function addTenantMemberAction(_previous: FormState, form: FormData): Promise<FormState> {
  const tenantId = text(form, "tenantId");
  const member = memberFrom(form);
  const result = await container().addTenantMember(tenantId, member);

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, memberValues(member));
  }
  redirect(`/plataforma/organizacoes/${tenantId}?membro=1`);
}
