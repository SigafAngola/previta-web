"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { container } from "@/composition/container";
import { redirectOnAuthError } from "./_lib/session";
import { text } from "./_lib/form-data";

// Server Actions partilhadas pelo shell e pela conta. Cada uma volta a passar pela API, que é quem autoriza.

export async function logoutAction(): Promise<void> {
  await container().logout(false);
  redirect("/login");
}

export async function logoutEverywhereAction(): Promise<void> {
  await container().logout(true);
  redirect("/login");
}

export async function selectTenantAction(form: FormData): Promise<void> {
  const result = await container().selectTenant(text(form, "tenantId"));
  if (!result.ok) {
    redirectOnAuthError(result.error);
    redirect("/organizacao?erro=1");
  }
  redirect("/");
}

export async function revokeSessionAction(form: FormData): Promise<void> {
  const result = await container().revokeSession(text(form, "sessionId"));
  if (!result.ok) {
    redirectOnAuthError(result.error);
  }
  revalidatePath("/conta");
}
