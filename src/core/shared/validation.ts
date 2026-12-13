import type { FieldErrors } from "./errors";

/** Junta erros por campo; um campo sem mensagens não aparece. */
export class FieldErrorsBuilder {
  private readonly errors: Record<string, string[]> = {};

  add(field: string, message: string): this {
    (this.errors[field] ??= []).push(message);
    return this;
  }

  check(condition: boolean, field: string, message: string): this {
    return condition ? this : this.add(field, message);
  }

  get hasErrors(): boolean {
    return Object.keys(this.errors).length > 0;
  }

  build(): FieldErrors {
    return this.errors;
  }
}

// Mesma regra prática que a API: algo@algo.algo, sem espaços, até 254 caracteres.
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isEmail(value: string): boolean {
  return value.length <= 254 && emailPattern.test(value);
}
