"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { loadConfig } from "@/composition/config";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { text } from "../../_lib/form-data";

/** Token de redefinição: httpOnly, só para esta rota, apagado ao usar. Nunca chega ao JavaScript do browser. */
const ResetCookie = "previta_password_reset";

/** Passo 1: pede o código. A API responde igual com ou sem conta: a página também. */
export async function requestCodeAction(_previous: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email");
  const result = await container().requestPasswordReset(email);
  if (!result.ok) {
    return formStateFrom(result.error, { step: "email", email });
  }
  return { values: { step: "code", email, codeLength: String(result.value.codeLength) } };
}

/** Passo 2: confirma o código recebido por email. */
export async function verifyCodeAction(_previous: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email");
  const codeLength = text(form, "codeLength");
  const result = await container().verifyPasswordResetCode(email, text(form, "code"));
  if (!result.ok) {
    return formStateFrom(result.error, { step: "code", email, codeLength });
  }

  (await cookies()).set(ResetCookie, result.value.resetToken, {
    httpOnly: true,
    secure: loadConfig().secureCookies,
    sameSite: "strict",
    path: "/recuperar-password",
    expires: result.value.expiresAt,
  });
  return { values: { step: "password", email } };
}

/** Passo 3: grava a nova palavra-passe. A API termina todas as sessões do utilizador. */
export async function resetPasswordAction(_previous: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email");
  const store = await cookies();
  const token = store.get(ResetCookie)?.value;
  if (!token) {
    return { message: "O pedido expirou. Peça um código novo.", values: { step: "email", email } };
  }

  const result = await container().resetPassword(token, text(form, "newPassword"), text(form, "confirmation"));
  if (!result.ok) {
    // A palavra-passe nunca volta para o browser.
    return formStateFrom(result.error, { step: "password", email });
  }

  store.delete({ name: ResetCookie, path: "/recuperar-password" });
  redirect("/login?password=alterada");
}
