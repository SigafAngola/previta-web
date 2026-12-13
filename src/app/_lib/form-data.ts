/** Texto de um campo do formulário (vazio se não existir ou não for texto). */
export function text(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

/** Todos os valores de um campo com várias escolhas (caixas de selecção). */
export function list(form: FormData, name: string): string[] {
  return form.getAll(name).filter((value): value is string => typeof value === "string" && value.length > 0);
}
