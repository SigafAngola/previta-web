import { validationError } from "../shared/errors";
import { fail, type Result } from "../shared/result";
import { FieldErrorsBuilder } from "../shared/validation";
import { MinPasswordLength } from "./domain";

/** Resposta ao passo 1: a API responde sempre igual, tenha ou não o email conta (não revela contas). */
export interface PasswordResetRequested {
  readonly codeLength: number;
  readonly codeExpiresInSeconds: number;
}

/** Token de redefinição (uso único, 15 min). Fica num cookie httpOnly, nunca no JavaScript do browser. */
export interface PasswordResetToken {
  readonly resetToken: string;
  readonly expiresAt: Date;
}

/** Porta para a recuperação de palavra-passe: /api/v1/auth/password. */
export interface PasswordResetGateway {
  requestCode(email: string): Promise<Result<PasswordResetRequested>>;
  verifyCode(email: string, code: string): Promise<Result<PasswordResetToken>>;
  reset(resetToken: string, newPassword: string): Promise<Result<void>>;
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function makeRequestPasswordReset(deps: { reset: PasswordResetGateway }) {
  return async (email: string): Promise<Result<PasswordResetRequested>> => {
    const value = email.trim();
    return emailPattern.test(value) ? deps.reset.requestCode(value) : fail(validationError({ email: ["Indique o email da sua conta."] }));
  };
}

export function makeVerifyPasswordResetCode(deps: { reset: PasswordResetGateway }) {
  return async (email: string, code: string): Promise<Result<PasswordResetToken>> => {
    const value = code.replace(/\s/g, "");
    return /^\d{4,10}$/.test(value) ? deps.reset.verifyCode(email.trim(), value) : fail(validationError({ code: ["O código tem só algarismos."] }));
  };
}

export function makeResetPassword(deps: { reset: PasswordResetGateway }) {
  return async (resetToken: string, newPassword: string, confirmation: string): Promise<Result<void>> => {
    const errors = new FieldErrorsBuilder()
      .check(newPassword.length >= MinPasswordLength, "newPassword", `A nova palavra-passe tem pelo menos ${MinPasswordLength} caracteres.`)
      .check(newPassword === confirmation, "confirmation", "As palavras-passe não coincidem.");
    return errors.hasErrors ? fail(validationError(errors.build())) : deps.reset.reset(resetToken, newPassword);
  };
}
