"use server";

import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { text, version } from "../../../_lib/form-data";
import { redirectOnAuthError } from "../../../_lib/session";

const companyPath = (id: string) => `/empresas/${encodeURIComponent(id)}`;

export async function renameCompanyAction(_previous: FormState, form: FormData): Promise<FormState> {
  const companyId = text(form, "companyId");
  const name = text(form, "name");
  const result = await container().renameCompany(companyId, name, version(form));

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, { name });
  }
  redirect(`${companyPath(companyId)}?alterada=1`);
}

/** Desactiva ou reactiva, conforme o campo "active". */
export async function setCompanyActiveAction(_previous: FormState, form: FormData): Promise<FormState> {
  const companyId = text(form, "companyId");
  const active = text(form, "active") === "true";
  const result = await container().setCompanyActive(companyId, active, version(form));

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error);
  }
  redirect(`${companyPath(companyId)}?${active ? "reactivada" : "desactivada"}=1`);
}

export async function setWorkerLimitAction(_previous: FormState, form: FormData): Promise<FormState> {
  const companyId = text(form, "companyId");
  const raw = text(form, "maxWorkers");
  const active = Number.parseInt(text(form, "activeWorkers"), 10) || 0;
  const result = await container().setWorkerLimit(companyId, raw, active, version(form));

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, { maxWorkers: raw });
  }
  redirect(`${companyPath(companyId)}?limite=1`);
}
