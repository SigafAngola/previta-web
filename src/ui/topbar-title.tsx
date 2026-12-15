"use client";

import { usePathname } from "next/navigation";

export interface TopbarPlace {
  readonly href: string;
  readonly label: string;
  /** Secção do menu; nula no Painel. */
  readonly section: string | null;
}

/** A página do menu que contém o endereço actual: a de endereço mais longo (ex.: /exames/catalogo antes de /exames). */
export function placeOf(pathname: string, places: readonly TopbarPlace[]): TopbarPlace | undefined {
  return places
    .filter((p) => (p.href === "/" ? pathname === "/" : pathname === p.href || pathname.startsWith(`${p.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

/** Título do cabeçalho: onde a pessoa está ("Saúde ocupacional › Exames"), conforme o menu lateral. */
export function TopbarTitle({ places }: { readonly places: readonly TopbarPlace[] }) {
  const place = placeOf(usePathname(), places);
  if (!place) {
    return <p className="topbar-title">PreVita</p>;
  }

  return (
    <p className="topbar-title">
      {place.section && (
        <>
          <span className="topbar-section">{place.section}</span>
          <span className="topbar-separator" aria-hidden="true">›</span>
        </>
      )}
      {place.label}
    </p>
  );
}
