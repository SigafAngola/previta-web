/** Erros por campo, com o nome do campo como chave (igual ao `errors` do ProblemDetails da API). */
export type FieldErrors = Readonly<Record<string, readonly string[]>>;

/**
 * Erro esperado. `code` é estável e é por ele que se decide (catálogo em docs/api/error-codes.md da API);
 * `message` é só uma descrição de recurso.
 */
export interface AppError {
  readonly code: string;
  readonly message: string;
  readonly status?: number;
  readonly fieldErrors?: FieldErrors;
  readonly traceId?: string;
}

export const ErrorCodes = {
  ValidationFailed: "VALIDATION.FAILED",
  Unauthenticated: "AUTH.UNAUTHENTICATED",
  InvalidCredentials: "AUTH.INVALID_CREDENTIALS",
  InvalidRefreshToken: "AUTH.INVALID_REFRESH_TOKEN",
  InvalidToken: "AUTH.INVALID_TOKEN",
  SessionRevoked: "AUTH.SESSION_REVOKED",
  Forbidden: "AUTH.FORBIDDEN",
  TenantRequired: "TENANT.REQUIRED",
  TenantNotMember: "TENANT.NOT_MEMBER",
  TenantInactive: "TENANT.INACTIVE",
  RateLimited: "REQUEST.RATE_LIMITED",
  // Concorrência optimista: o registo mudou desde que a página o leu (If-Match).
  VersionMismatch: "CONCURRENCY.VERSION_MISMATCH",
  Conflict: "CONCURRENCY.CONFLICT",
  // Erros do lado do cliente, sem resposta da API.
  Network: "CLIENT.NETWORK",
  Timeout: "CLIENT.TIMEOUT",
  UnexpectedResponse: "CLIENT.UNEXPECTED_RESPONSE",
} as const;

const sessionEndingCodes: ReadonlySet<string> = new Set([
  ErrorCodes.Unauthenticated,
  ErrorCodes.InvalidRefreshToken,
  ErrorCodes.InvalidToken,
  ErrorCodes.SessionRevoked,
]);

export function appError(code: string, message: string, extra?: Omit<AppError, "code" | "message">): AppError {
  return { code, message, ...extra };
}

/** Erros de validação feitos no cliente, no mesmo formato que os da API. */
export function validationError(fieldErrors: FieldErrors): AppError {
  return appError(ErrorCodes.ValidationFailed, "Um ou mais campos são inválidos.", { status: 400, fieldErrors });
}

/** A sessão já não é válida: o utilizador tem de voltar a entrar. */
export function endsSession(error: AppError): boolean {
  return sessionEndingCodes.has(error.code);
}

/** O utilizador tem várias organizações e tem de escolher uma, ou escolheu uma a que já não pertence. */
export function needsTenant(error: AppError): boolean {
  return error.code === ErrorCodes.TenantRequired || error.code === ErrorCodes.TenantNotMember;
}
