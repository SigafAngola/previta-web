/** Parâmetros comuns de listagem da API (ADR-016): page, pageSize, sort e q. */
export interface PageQuery {
  readonly page: number;
  readonly pageSize: number;
  readonly sort?: string;
  readonly q?: string;
}

export interface Page<T> {
  readonly items: readonly T[];
  readonly page: number;
  readonly pageSize: number;
  readonly totalCount: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
}

export const DefaultPageSize = 20;
export const MaxPageSize = 100;
export const MaxSearchLength = 100;

type RawParams = Readonly<Record<string, string | readonly string[] | undefined>>;

function first(value: string | readonly string[] | undefined): string | undefined {
  return typeof value === "string" ? value : value?.[0];
}

function positiveInt(value: string | undefined, fallback: number, max = Number.MAX_SAFE_INTEGER): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.min(parsed, max) : fallback;
}

/**
 * Converte parâmetros do URL numa PageQuery válida: valores fora dos limites voltam ao valor por omissão
 * e só se aceitam campos de ordenação da allow-list do endpoint, para nunca provocar um 400 PAGING.*.
 */
export function pageQueryFrom(params: RawParams, allowedSort: readonly string[]): PageQuery {
  const sort = first(params.sort);
  const sortField = sort?.startsWith("-") ? sort.slice(1) : sort;
  const q = first(params.q)?.trim().slice(0, MaxSearchLength);

  return {
    page: positiveInt(first(params.page), 1),
    pageSize: positiveInt(first(params.pageSize), DefaultPageSize, MaxPageSize),
    sort: sortField && allowedSort.includes(sortField) ? sort : undefined,
    q: q ? q : undefined,
  };
}

/** Lê um filtro do URL e só o aceita se for um dos valores permitidos. */
export function filterFrom<T extends string>(params: RawParams, name: string, allowed: readonly T[]): T | undefined {
  const value = first(params[name]);
  return allowed.find((candidate) => candidate === value);
}
