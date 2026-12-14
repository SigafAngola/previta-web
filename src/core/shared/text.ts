import type { FieldErrors } from "./errors";
import { FieldErrorsBuilder } from "./validation";

/** Nome obrigatório com limite de tamanho, depois de tirar os espaços das pontas (mesma regra que a API). */
export function validateName(name: string, maxLength: number, field = "name"): FieldErrors | null {
  const trimmed = name.trim();
  const errors = new FieldErrorsBuilder().check(
    trimmed.length > 0 && trimmed.length <= maxLength,
    field,
    `O nome é obrigatório e tem no máximo ${maxLength} caracteres.`,
  );
  return errors.hasErrors ? errors.build() : null;
}
