import Link from "next/link";
import type { ReactNode } from "react";

/** Cartão do painel: título, subtítulo, ligação opcional e o gráfico. */
export function DashCard({
  title,
  subtitle,
  link,
  children,
}: {
  readonly title: string;
  readonly subtitle: string;
  readonly link?: { readonly href: string; readonly label: string };
  readonly children: ReactNode;
}) {
  return (
    <section className="dash-card" aria-label={title}>
      <header className="dash-card-head">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        {link && (
          <Link href={link.href} className="button">
            {link.label}
          </Link>
        )}
      </header>
      <div className="dash-card-body">{children}</div>
    </section>
  );
}
