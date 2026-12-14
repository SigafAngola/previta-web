import Link from "next/link";

/**
 * Símbolo PreVita "Cruz viva": quatro pétalas à volta de um centro claro. É o ponto do "i" no logótipo
 * e, sozinho, o ícone da aplicação. As cores vêm do CSS (.cross e .cross--on-dark), para fundo claro,
 * fundo escuro e modo escuro.
 */
export function CrossMark({ className }: { readonly className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className ? `cross ${className}` : "cross"} aria-hidden="true" focusable="false">
      <rect className="cross-a" x="8" y="0.5" width="8" height="11" rx="4" />
      <rect className="cross-a" x="12.5" y="8" width="11" height="8" rx="4" />
      <rect className="cross-b" x="0.5" y="8" width="11" height="8" rx="4" />
      <rect className="cross-b" x="8" y="12.5" width="8" height="11" rx="4" />
      <circle className="cross-c" cx="12" cy="12" r="2.6" />
    </svg>
  );
}

/**
 * Nome como logótipo: "Pre" em grafite, "Vita" (vida) em verde, e o ponto do "i" é a Cruz viva.
 * Usa o "ı" sem ponto (U+0131, incluído no subconjunto latin do Inter) com o símbolo por cima.
 */
function Wordmark() {
  return (
    <span className="wordmark" aria-hidden="true">
      <span className="wordmark-pre">Pre</span>
      <span className="wordmark-vita">
        V<span className="wordmark-i">ı<CrossMark className="wordmark-dot" /></span>ta
      </span>
    </span>
  );
}

interface BrandProps {
  /** "on-dark" para fundos escuros da marca. */
  readonly tone?: "default" | "on-dark";
  /** false onde a página inicial não faz sentido como destino (login). */
  readonly link?: boolean;
  /** Versão curta: só o nome, sem o slogan (barras e espaços pequenos). */
  readonly short?: boolean;
  readonly className?: string;
}

/** Logótipo PreVita: nome com a Cruz viva e, na versão completa, o slogan por baixo. */
export function Brand({ tone = "default", link = true, short = false, className }: BrandProps) {
  const classes = ["brand", tone === "on-dark" ? "brand--on-dark" : null, className].filter(Boolean).join(" ");
  const content = (
    <>
      <Wordmark />
      {!short && <span className="brand-tagline">Prevenir hoje. Proteger o futuro.</span>}
    </>
  );
  const label = short ? "PreVita" : "PreVita, prevenir hoje, proteger o futuro";

  return link ? (
    <Link href="/" className={classes} aria-label={`${label}, página inicial`}>
      {content}
    </Link>
  ) : (
    <div className={classes} role="img" aria-label={label}>
      {content}
    </div>
  );
}
