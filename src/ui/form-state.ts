import type { AppError, FieldErrors } from "@/core/shared/errors";
import { errorMessage } from "./error-messages";

/** Estado devolvido por uma Server Action de formulário ao componente (useActionState). Só dados serializáveis. */
export interface FormState {
  readonly message?: string;
  readonly traceId?: string;
  readonly fieldErrors?: FieldErrors;
  /** Valores enviados, para o formulário não se apagar quando há erros. Nunca inclui passwords. */
  readonly values?: Readonly<Record<string, string | readonly string[]>>;
}

export const initialFormState: FormState = {};

export function formStateFrom(error: AppError, values?: FormState["values"]): FormState {
  return { message: errorMessage(error), traceId: error.traceId, fieldErrors: error.fieldErrors, values };
}

/** Erros por campo: aceita o nome do campo com ou sem maiúscula inicial (a API usa PascalCase nos validadores). */
export function fieldError(state: FormState, field: string): string | undefined {
  const errors = state.fieldErrors;
  if (!errors) {
    return undefined;
  }
  const pascal = field.charAt(0).toUpperCase() + field.slice(1);
  return (errors[field] ?? errors[pascal])?.[0];
}
