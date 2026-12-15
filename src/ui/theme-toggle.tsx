import { MoonIcon, SunIcon } from "./icons";

type ThemeToggleProps = {
  /** Tema actual (lido do cookie no servidor). */
  readonly theme: "light" | "dark";
  /** Server Action que grava o tema escolhido (recebe o campo "theme"). */
  readonly action: (form: FormData) => Promise<void>;
  readonly className?: string;
};

/** Botão que alterna entre o modo claro e o escuro. Funciona sem JavaScript: é um formulário. */
export function ThemeToggle({ theme, action, className }: ThemeToggleProps) {
  const next = theme === "dark" ? "light" : "dark";
  const label = theme === "dark" ? "Modo claro" : "Modo escuro";
  return (
    <form action={action} className={className}>
      <input type="hidden" name="theme" value={next} />
      <button type="submit" className="button button-small theme-toggle" aria-label={`Mudar para ${label.toLowerCase()}`} title={label}>
        {theme === "dark" ? <SunIcon /> : <MoonIcon />}
        <span>{label}</span>
      </button>
    </form>
  );
}
