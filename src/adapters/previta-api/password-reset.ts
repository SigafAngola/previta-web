import type { PasswordResetGateway, PasswordResetRequested, PasswordResetToken } from "@/core/identity/password-reset";
import { ok, type Result } from "@/core/shared/result";
import type { PrevitaHttpClient } from "./http-client";

interface PasswordResetTokenDto {
  resetToken: string;
  expiresAt: string;
}

/** Adaptador da porta PasswordResetGateway: /api/v1/auth/password (anónimo, com limite de pedidos). */
export class ApiPasswordResetGateway implements PasswordResetGateway {
  constructor(private readonly http: PrevitaHttpClient) {}

  requestCode(email: string): Promise<Result<PasswordResetRequested>> {
    return this.http.post<PasswordResetRequested>("/auth/password/forgot", { email });
  }

  async verifyCode(email: string, code: string): Promise<Result<PasswordResetToken>> {
    const result = await this.http.post<PasswordResetTokenDto>("/auth/password/verify-code", { email, code });
    return result.ok ? ok({ resetToken: result.value.resetToken, expiresAt: new Date(result.value.expiresAt) }) : result;
  }

  reset(resetToken: string, newPassword: string): Promise<Result<void>> {
    return this.http.post<void>("/auth/password/reset", { resetToken, newPassword });
  }
}
