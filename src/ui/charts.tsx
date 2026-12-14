import Link from "next/link";
import type { ReactNode } from "react";
import { axisScale } from "@/core/statistics/overview";

/*
 * Gráficos do painel em HTML e CSS, desenhados no servidor (sem bibliotecas nem JavaScript no browser).
 * Regras: marcas finas (colunas até 24px, pontas de dados arredondadas a 4px e base recta), 2px de intervalo entre
 * segmentos, grelha discreta, uma legenda a partir de duas séries, valores no tooltip (rato e teclado) e sempre
 * uma tabela com os mesmos números. As cores vêm de --series-* (claro e escuro escolhidos e validados à parte).
 */

const numberFormat = new Intl.NumberFormat("pt-PT");

export const formatNumber = (value: number) => numberFormat.format(value);

/* ---------- Indicadores ---------- */

interface StatTileProps {
  readonly label: string;
  readonly icon: ReactNode;
  readonly value: number | string;
  readonly hint?: ReactNode;
  readonly href?: string;
}

/** Indicador: ícone e nome, número em destaque e uma linha de contexto. */
export function StatTile({ label, icon, value, hint, href }: StatTileProps) {
  const body = (
    <>
      <span className="stat-label">
        {icon}
        {label}
      </span>
      <span className="stat-value">{typeof value === "number" ? formatNumber(value) : value}</span>
      {hint && <span className="stat-hint">{hint}</span>}
    </>
  );
  return href ? (
    <Link href={href} className="stat-tile">
      {body}
    </Link>
  ) : (
    <div className="stat-tile">{body}</div>
  );
}

/** Variação com sinal e direcção por texto e seta (a cor nunca é a única pista). */
export function Delta({ value, unit, period }: { readonly value: number; readonly unit: string; readonly period: string }) {
  if (value === 0) {
    return <>{`Igual ${period}`}</>;
  }
  const up = value > 0;
  return (
    <>
      <span className={up ? "delta delta-up" : "delta delta-down"}>
        <span aria-hidden="true">{up ? "▲" : "▼"}</span> {up ? "+" : "−"}
        {formatNumber(Math.abs(value))}
        {unit && ` ${unit}`}
      </span>{" "}
      {period}
    </>
  );
}

/* ---------- Colunas (uma série ou empilhadas) ---------- */

export interface ChartSeries {
  readonly name: string;
  /** Classe com a cor da série (ex.: "series-1"). */
  readonly tone: string;
}

export interface ColumnDatum {
  readonly key: string;
  /** Rótulo no eixo (curto). */
  readonly label: string;
  /** Nome completo, para o tooltip e a tabela. */
  readonly fullLabel: string;
  /** Um valor por série, pela ordem de `series`. */
  readonly values: readonly number[];
}

interface ColumnChartProps {
  readonly title: string;
  readonly unit: string;
  readonly series: readonly ChartSeries[];
  readonly data: readonly ColumnDatum[];
  /** Mostrar o rótulo do eixo de n em n colunas, a contar do fim (o último aparece sempre). */
  readonly labelEvery?: number;
  /** Coluna cujo total fica escrito por cima (ex.: o mês actual ou o pico). */
  readonly labelIndex?: number;
}

export function ColumnChart({ title, unit, series, data, labelEvery = 1, labelIndex }: ColumnChartProps) {
  const totals = data.map((datum) => datum.values.reduce((sum, value) => sum + value, 0));
  const scale = axisScale(totals);
  const stacked = series.length > 1;

  return (
    <figure className="chart">
      {stacked && <Legend series={series} />}
      <div className="chart-plot">
        <div className="chart-grid" aria-hidden="true">
          {scale.ticks.map((tick) => (
            <span key={tick} className={tick === 0 ? "chart-gridline chart-baseline" : "chart-gridline"} style={{ bottom: `${(tick / scale.max) * 100}%` }}>
              <span className="chart-tick">{formatNumber(tick)}</span>
            </span>
          ))}
        </div>
        <ol className="chart-columns" aria-label={title}>
          {data.map((datum, index) => {
            const total = totals[index] ?? 0;
            // Conta a partir do fim: o último rótulo aparece sempre e nunca encosta ao anterior.
            const showLabel = (data.length - 1 - index) % labelEvery === 0;
            const description = stacked
              ? `${datum.fullLabel}: ${formatNumber(total)} ${unit} (${series.map((s, i) => `${s.name} ${formatNumber(datum.values[i] ?? 0)}`).join(", ")})`
              : `${datum.fullLabel}: ${formatNumber(total)} ${unit}`;
            return (
              <li key={datum.key} className="chart-column" tabIndex={0} aria-label={description}>
                <span className="chart-stack" style={{ height: `${(total / scale.max) * 100}%` }}>
                  {datum.values.map((value, i) =>
                    value > 0 ? <span key={series[i]?.name ?? i} className={`chart-segment ${series[i]?.tone ?? "series-1"}`} style={{ flexGrow: value }} /> : null,
                  )}
                  {index === labelIndex && total > 0 && <span className="chart-cap">{formatNumber(total)}</span>}
                </span>
                <span className="chart-tip" aria-hidden="true">
                  <span className="chart-tip-title">{datum.fullLabel}</span>
                  <span className="chart-tip-row">
                    <strong>{formatNumber(total)}</strong> {unit}
                  </span>
                  {stacked &&
                    series.map((s, i) => (
                      <span key={s.name} className="chart-tip-row">
                        <span className={`line-key ${s.tone}`} />
                        <strong>{formatNumber(datum.values[i] ?? 0)}</strong> {s.name}
                      </span>
                    ))}
                </span>
                <span className={showLabel ? "chart-x" : "chart-x chart-x-hidden"} aria-hidden="true">
                  {datum.label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <ChartTable
        caption={title}
        head={["Período", ...(stacked ? series.map((s) => s.name) : []), `Total (${unit})`]}
        rows={data.map((datum, index) => [datum.fullLabel, ...(stacked ? datum.values.map(formatNumber) : []), formatNumber(totals[index] ?? 0)])}
      />
    </figure>
  );
}

function Legend({ series }: { readonly series: readonly ChartSeries[] }) {
  return (
    <ul className="chart-legend" aria-label="Legenda">
      {series.map((s) => (
        <li key={s.name}>
          <span className={`swatch ${s.tone}`} aria-hidden="true" />
          {s.name}
        </li>
      ))}
    </ul>
  );
}

/* ---------- Barras horizontais ordenadas ---------- */

export interface BarDatum {
  readonly name: string;
  readonly value: number;
  /** Linhas de contexto (ex.: "Outras", "Sem função") ficam em cinzento, depois das ordenadas. */
  readonly muted?: boolean;
}

/** Comparar partes: uma barra por linha, numa base comum, valor na ponta. */
export function RankedBars({ title, unit, data }: { readonly title: string; readonly unit: string; readonly data: readonly BarDatum[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure className="chart">
      <ul className="bars" aria-label={title}>
        {data.map((d) => (
          <li key={d.name} className={d.muted ? "bar-row bar-row-muted" : "bar-row"}>
            <span className="bar-name">{d.name}</span>
            <span className="bar-track" role="img" aria-label={`${d.name}: ${formatNumber(d.value)} ${unit}`}>
              {d.value > 0 && <span className="bar-fill" style={{ width: `${(d.value / max) * 100}%` }} />}
              <span className="bar-value">{formatNumber(d.value)}</span>
            </span>
          </li>
        ))}
      </ul>
      <ChartTable caption={title} head={["Nome", `Total (${unit})`]} rows={data.map((d) => [d.name, formatNumber(d.value)])} />
    </figure>
  );
}

/* ---------- Lista de medidores ---------- */

export interface MeterDatum {
  readonly key: string;
  readonly name: string;
  readonly href?: string;
  readonly value: number;
  /** Nulo = sem limite: a barra fica só com o traço e o texto di-lo. */
  readonly limit: number | null;
}

/** Uma razão por linha, cada uma contra o seu limite (ocupação de cada empresa). */
export function MeterList({ title, unit, data }: { readonly title: string; readonly unit: string; readonly data: readonly MeterDatum[] }) {
  return (
    <figure className="chart">
      <ul className="meters" aria-label={title}>
        {data.map((d) => {
          const full = d.limit !== null && d.value >= d.limit;
          const ratio = d.limit === null ? 0 : d.limit > 0 ? Math.min(1, d.value / d.limit) : 1;
          const figure = d.limit === null ? `${formatNumber(d.value)} · sem limite` : `${formatNumber(d.value)} / ${formatNumber(d.limit)}`;
          return (
            <li key={d.key} className="meter-row">
              <span className="meter-name">
                {d.href ? <Link href={d.href}>{d.name}</Link> : d.name}
                {full && <span className="badge badge-danger">No limite</span>}
              </span>
              <span
                className={d.limit === null ? "gauge gauge-open" : full ? "gauge gauge-full" : "gauge"}
                role="img"
                aria-label={d.limit === null ? `${d.name}: ${formatNumber(d.value)} ${unit}, sem limite` : `${d.name}: ${formatNumber(d.value)} de ${formatNumber(d.limit)} ${unit}`}
              >
                {ratio > 0 && <span style={{ width: `${ratio * 100}%` }} />}
              </span>
              <span className="meter-figure">{figure}</span>
            </li>
          );
        })}
      </ul>
      <ChartTable
        caption={title}
        head={["Empresa", `Activos (${unit})`, "Limite"]}
        rows={data.map((d) => [d.name, formatNumber(d.value), d.limit === null ? "Sem limite" : formatNumber(d.limit)])}
      />
    </figure>
  );
}

/* ---------- Tabela alternativa ---------- */

/** Os mesmos números em tabela: para leitores de ecrã, impressão e quem prefere ler valores. */
export function ChartTable({ caption, head, rows }: { readonly caption: string; readonly head: readonly string[]; readonly rows: readonly (readonly string[])[] }) {
  return (
    <details className="chart-table">
      <summary>Ver tabela</summary>
      <div className="table-wrap">
        <table>
          <caption className="visually-hidden">{caption}</caption>
          <thead>
            <tr>
              {head.map((cell, i) => (
                <th key={cell} scope="col" className={i > 0 ? "cell-number" : undefined}>
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[0]}>
                {row.map((cell, i) =>
                  i === 0 ? (
                    <th key={i} scope="row">
                      {cell}
                    </th>
                  ) : (
                    <td key={i} className="cell-number">
                      {cell}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/* ---------- Estado vazio ---------- */

export function EmptyChart({ icon, title, children }: { readonly icon: ReactNode; readonly title: string; readonly children?: ReactNode }) {
  return (
    <div className="empty-chart">
      <span className="empty-chart-icon" aria-hidden="true">
        {icon}
      </span>
      <p className="empty-chart-title">{title}</p>
      {children && <p className="muted">{children}</p>}
    </div>
  );
}
