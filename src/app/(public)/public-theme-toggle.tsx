import { ThemeToggle } from "@/ui/theme-toggle";
import { setThemeAction } from "../actions";
import { currentTheme } from "../_lib/theme";

/** Botão de modo claro/escuro das páginas públicas (login, registo, recuperação), no canto do formulário. */
export async function PublicThemeToggle() {
  return <ThemeToggle theme={await currentTheme()} action={setThemeAction} className="login-theme" />;
}
