"use server";

import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { text, version } from "../../_lib/form-data";
import { redirectOnAuthError } from "../../_lib/session";

export async function submitLicenseAction(_previous: FormState, form: FormData): Promise<FormState> {
  const companyId = text(form, "companyId");
  const proof = form.get("proof");
  if (!(proof instanceof File) || proof.size === 0) {
    return { message: "Seleccione o comprovativo de pagamento.", fieldErrors: { proof: ["Seleccione o comprovativo de pagamento."] } };
  }
  if (proof.size > 10_000_000) {
    return { message: "O comprovativo excede 10 MB." };
  }
  const result = companyId
    ? await container().submitCompanyLicense(companyId, proof)
    : await container().submitOrganizationLicense(proof);
  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error);
  }
  redirect(`/licencas${companyId ? `?companyId=${encodeURIComponent(companyId)}&submetida=1` : "?submetida=1"}`);
}

export async function approveLicenseAction(_previous: FormState, form: FormData): Promise<FormState> {
  const licenseId = text(form, "licenseId");
  const companyId = text(form, "companyId");
  const validFrom = text(form, "validFrom");
  const validUntil = text(form, "validUntil");
  const expectedVersion = version(form);
  const result = companyId
    ? await container().approveCompanyLicense(companyId, licenseId, validFrom, validUntil, expectedVersion)
    : await container().approveOrganizationLicense(licenseId, validFrom, validUntil, undefined, expectedVersion);
  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, { validFrom, validUntil });
  }
  redirect(`/licencas${companyId ? `?companyId=${encodeURIComponent(companyId)}&aprovada=1` : "?aprovada=1"}`);
}

export async function rejectLicenseAction(_previous: FormState, form: FormData): Promise<FormState> {
  const licenseId = text(form, "licenseId");
  const companyId = text(form, "companyId");
  const reason = text(form, "reason");
  const expectedVersion = version(form);
  if (!reason.trim()) return { message: "Indique o motivo da rejeição.", fieldErrors: { reason: ["Indique o motivo da rejeição."] } };
  const result = companyId
    ? await container().rejectCompanyLicense(companyId, licenseId, reason, expectedVersion)
    : await container().rejectOrganizationLicense(licenseId, reason, undefined, expectedVersion);
  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, { reason });
  }
  redirect(`/licencas${companyId ? `?companyId=${encodeURIComponent(companyId)}&rejeitada=1` : "?rejeitada=1"}`);
}
