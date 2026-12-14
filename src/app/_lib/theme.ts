import "server-only";
import { cookies } from "next/headers";

/** Tema da interface. O claro é o padrão; o escuro só aparece quando o utilizador o escolhe. */
export type Theme = "light" | "dark";

export const ThemeCookie = "previta_theme";

/** Lido no servidor, para a página já chegar ao browser com o tema certo (sem piscar). */
export async function currentTheme(): Promise<Theme> {
  return (await cookies()).get(ThemeCookie)?.value === "dark" ? "dark" : "light";
}
