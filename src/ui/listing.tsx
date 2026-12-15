import Link from "next/link";
import type { ReactNode } from "react";
import type { AppError } from "@/core/shared/errors";
import type { Page } from "@/core/shared/paging";
import { errorMessage } from "./error-messages";
import { SearchIcon } from "./icons";

type Params = Readonly<Record<string, string | undefined>>;

function hrefWith(basePath: string, params: Params, changes: Params): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...params, ...changes })) {
    if (value) {
      search.set(key, value);
    }
  }
  const query = search.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function PageHeader({ title, description, actions }: { readonly title: string; readonly description?: string; readonly actions?: ReactNode }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

interface FilterBarProps {
  readonly basePath: string;
  readonly q?: string;
  readonly searchLabel: string;
  /** Botões de acção (novo registo, etc.), à esquerda, como numa barra de ferramentas. */
  readonly actions?: ReactNode;
  readonly children?: ReactNode;
}

/**
 * Barra de ferramentas da listagem: acções à esquerda, pesquisa e filtros à direita.
 * Os filtros vão por GET: o estado fica no URL, por isso dá para partilhar e voltar atrás.
 */
export function FilterBar({ basePath, q, searchLabel, actions, children }: FilterBarProps) {
  return (
    <div className="toolbar">
      {actions && <div className="toolbar-actions">{actions}</div>}
      <form className="filter-bar" action={basePath} role="search">
        <div className="field field-inline search-field">
          <label htmlFor="q" className="visually-hidden">
            {searchLabel}
          </label>
          <span className="input-icon" aria-hidden="true">
            <SearchIcon />
          </span>
          <input id="q" name="q" type="search" defaultValue={q} maxLength={100} placeholder={searchLabel} />
        </div>
        {children}
        <button type="submit" className="button">
          Filtrar
        </button>
      </form>
    </div>
  );
}

/** Separadores de estado (Todas, Activas, ...): um clique filtra, sem abrir listas. Mantém a pesquisa e a ordenação. */
export function StatusTabs({
  basePath,
  params,
  value,
  allLabel,
  options,
  label,
  name = "status",
}: {
  readonly basePath: string;
  readonly params: Params;
  readonly value?: string;
  readonly allLabel: string;
  readonly options: readonly { readonly value: string; readonly label: string }[];
  readonly label: string;
  /** Parâmetro do endereço que os separadores mudam (por omissão, status). */
  readonly name?: string;
}) {
  const tabs = [{ value: undefined, label: allLabel }, ...options];
  return (
    <nav className="segmented" aria-label={label}>
      {tabs.map((tab) => (
        <Link
          key={tab.label}
          href={hrefWith(basePath, params, { [name]: tab.value, page: undefined })}
          aria-current={value === tab.value ? "page" : undefined}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

export function SelectFilter({
  name,
  label,
  value,
  options,
  allLabel = `${label}: todos`,
}: {
  readonly name: string;
  readonly label: string;
  readonly value?: string;
  readonly options: readonly { readonly value: string; readonly label: string }[];
  /** Texto da opção sem filtro (ex.: "Todas as empresas"). */
  readonly allLabel?: string;
}) {
  return (
    <div className="field field-inline">
      <label htmlFor={name} className="visually-hidden">
        {label}
      </label>
      <select id={name} name={name} defaultValue={value ?? ""}>
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Cabeçalho de coluna ordenável: alterna entre ascendente e descendente, como o `sort` da API. */
export function SortHeader({ label, field, basePath, params }: { readonly label: string; readonly field: string; readonly basePath: string; readonly params: Params }) {
  const current = params.sort;
  const ascending = current === field;
  const descending = current === `-${field}`;
  const next = ascending ? `-${field}` : field;
  return (
    <th scope="col" aria-sort={ascending ? "ascending" : descending ? "descending" : "none"}>
      <Link href={hrefWith(basePath, params, { sort: next, page: undefined })} className="sort-link">
        {label}
        <span aria-hidden="true">{ascending ? " ▲" : descending ? " ▼" : ""}</span>
      </Link>
    </th>
  );
}

export function Pagination<T>({ page, basePath, params }: { readonly page: Page<T>; readonly basePath: string; readonly params: Params }) {
  const totalPages = Math.max(page.totalPages, 1);
  const nearbyPages = page.page <= 3
    ? Array.from({ length: Math.min(5, totalPages) }, (_, index) => index + 1)
    : page.page >= totalPages - 2
      ? Array.from({ length: Math.min(5, totalPages) }, (_, index) => totalPages - Math.min(5, totalPages) + index + 1)
      : [1, page.page - 1, page.page, page.page + 1, totalPages];
  const visiblePages = [...new Set(nearbyPages)]
    .filter((number) => number >= 1 && number <= totalPages)
    .sort((a, b) => a - b);
  const preservedParams = { ...params, pageSize: String(page.pageSize) };
  const firstItem = page.totalCount === 0 ? 0 : (page.page - 1) * page.pageSize + 1;
  const lastItem = Math.min(page.page * page.pageSize, page.totalCount);

  return (
    <nav className="pagination" aria-label="Paginação">
      <form className="pagination-size" action={basePath} method="get">
        {Object.entries(params).filter(([key, value]) => key !== "page" && key !== "pageSize" && value).map(([key, value]) => (
          <input key={key} type="hidden" name={key} value={value} />
        ))}
        <label htmlFor="pageSize">Linhas por página</label>
        <select id="pageSize" name="pageSize" defaultValue={String(page.pageSize)}>
          {[...new Set([10, 20, 50, 100, page.pageSize])].sort((a, b) => a - b).map((size) => (
            <option key={size} value={size}>{size}</option>
          ))}
        </select>
        <button type="submit" className="button">Aplicar</button>
      </form>
      <p className="muted pagination-summary">
        {firstItem}–{lastItem} de {page.totalCount.toLocaleString("pt-PT")} · Página {page.page} de {totalPages}
      </p>
      <div className="pagination-links">
        {page.page > 1 ? (
          <Link className="button" href={hrefWith(basePath, preservedParams, { page: String(page.page - 1) })} rel="prev">
            Anterior
          </Link>
        ) : (
          <span className="button" aria-disabled="true">
            Anterior
          </span>
        )}
        <div className="pagination-pages" aria-label="Páginas">
          {visiblePages.map((number, index) => (
            <span className="pagination-page-group" key={number}>
              {index > 0 && visiblePages[index - 1] < number - 1 && <span className="pagination-ellipsis" aria-hidden="true">…</span>}
              {number === page.page ? (
                <span className="button pagination-current" aria-current="page">{number}</span>
              ) : (
                <Link className="button" href={hrefWith(basePath, preservedParams, { page: number === 1 ? undefined : String(number) })}>{number}</Link>
              )}
            </span>
          ))}
        </div>
        {page.hasNextPage ? (
          <Link className="button" href={hrefWith(basePath, preservedParams, { page: String(page.page + 1) })} rel="next">Próxima</Link>
        ) : (
          <span className="button" aria-disabled="true">Próxima</span>
        )}
      </div>
    </nav>
  );
}

export function EmptyState({ title, children }: { readonly title: string; readonly children?: ReactNode }) {
  return (
    <div className="empty-state">
      <p className="empty-title">{title}</p>
      {children}
    </div>
  );
}

export function ErrorState({ error }: { readonly error: AppError }) {
  return (
    <div className="alert alert-error" role="alert">
      <p>{errorMessage(error)}</p>
      {error.traceId && <p className="alert-trace">Referência: {error.traceId}</p>}
    </div>
  );
}

export function StatusBadge({ status }: { readonly status: string }) {
  const labels: Record<string, string> = { Active: "Activo", Inactive: "Inactivo", Revoked: "Revogado", Suspended: "Suspenso" };
  const tone = status === "Active" ? "badge-success" : "badge-neutral";
  return <span className={`badge ${tone}`}>{labels[status] ?? status}</span>;
}

const dateFormat = new Intl.DateTimeFormat("pt-PT", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Luanda" });
const preciseFormat = new Intl.DateTimeFormat("pt-PT", { dateStyle: "medium", timeStyle: "medium", timeZone: "Africa/Luanda" });

/** Data e hora de Luanda; `precise` mostra os segundos (útil no suporte, para cruzar com o relato do utilizador). */
export function DateTime({ value, precise = false }: { readonly value: Date; readonly precise?: boolean }) {
  return <time dateTime={value.toISOString()}>{(precise ? preciseFormat : dateFormat).format(value)}</time>;
}
