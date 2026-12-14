import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { AptitudeLabels, ExamKindLabels } from "@/core/clinical/exam";
import {
  ExamOutcomeLabels,
  ExamOutcomes,
  ExpiringDays,
  SurveillanceStatusLabels,
  expiryText,
  isExamOutcome,
  isSurveillanceFilterStatus,
  SurveillanceSortFields,
  type SurveillanceRow,
} from "@/core/clinical/surveillance";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { MaxPageSize, pageQueryFrom } from "@/core/shared/paging";
import { complianceLevel, type SurveillanceTotals } from "@/core/statistics/overview";
import { StatTile, formatNumber } from "@/ui/charts";
import { AlertIcon, CalendarIcon, CheckIcon, DownloadIcon, HardHatIcon, InboxIcon, ShieldIcon } from "@/ui/icons";
import { DateTime, EmptyState, ErrorState, FilterBar, PageHeader, Pagination, SelectFilter, SortHeader, StatusTabs } from "@/ui/listing";
import { checked, requireUser } from "../../_lib/session";

export const metadata: Metadata = { title: "Vencidos e a vencer" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

const dateOnly = new Intl.DateTimeFormat("pt-PT", { dateStyle: "short", timeZone: "UTC" });
const formatDateOnly = (value: string) => dateOnly.format(new Date(`${value}T00:00:00Z`));

export default async function SurveillancePage({ searchParams }: Props) {
  const [user, raw] = await Promise.all([requireUser(), searchParams]);
  if (!can(user, Permissions.ClinicalExamsRead)) {
    redirect("/");
  }

  const basePath = "/vigilancia";
  const query = pageQueryFrom(raw, SurveillanceSortFields);
  const status = isSurveillanceFilterStatus(raw.status) ? raw.status : undefined;
  const outcome = isExamOutcome(raw.outcome) ? raw.outcome : undefined;
  const companyId = typeof raw.companyId === "string" && raw.companyId ? raw.companyId : undefined;
  const params = { q: query.q, sort: query.sort, status, outcome, companyId, page: query.page > 1 ? String(query.page) : undefined };

  const [result, stats, companies] = await Promise.all([
    container().listSurveillance({ ...query, status, outcome, companyId }).then(checked),
    container().getStatistics().then(checked),
    container().listCompanies({ page: 1, pageSize: MaxPageSize, sort: "name", status: "Active" }).then(checked),
  ]);

  const clinical = stats.ok ? stats.value.clinical : null;
  const company = companyId ? clinical?.byCompany.find((c) => c.id === companyId) : undefined;
  // Com uma empresa escolhida, os números são os dela (a API manda as que precisam de mais atenção).
  const totals: SurveillanceTotals | null = company ?? clinical?.surveillance ?? null;
  const canRequest = can(user, Permissions.ClinicalExamsManage);
  const scope = company ? ` na ${company.name}` : stats.ok && stats.value.scoped ? " nas suas empresas" : "";
  const filtered = (changes: Record<string, string | undefined>) => hrefFor(basePath, { companyId }, changes);

  return (
    <>
      <PageHeader
        title="Exames vencidos e a vencer"
        description={`Vigilância de saúde dos trabalhadores activos, pelo último exame concluído. A vencer = vence nos próximos ${ExpiringDays} dias; vencido = a data de validade já passou.`}
        actions={
          <a className="button" href={`/relatorios/exportar/mapa-de-aptidao${companyId ? `?companyId=${encodeURIComponent(companyId)}` : ""}`}>
            <DownloadIcon />
            Mapa de aptidão (CSV)
          </a>
        }
      />

      {totals && (
        <>
          {totals.expired > 0 && (
            <div className="banner banner-danger" role="alert">
              <AlertIcon />
              <p>
                <strong>{totals.expired === 1 ? "1 trabalhador com o exame vencido" : `${formatNumber(totals.expired)} trabalhadores com o exame vencido`}</strong>
                Estão sem aptidão válida{scope}. Peça ou marque o exame periódico.
              </p>
              <Link href={filtered({ status: "Expired" })} className="button">
                Ver vencidos
              </Link>
            </div>
          )}
          {totals.expiring > 0 && (
            <div className="banner" role="status">
              <CalendarIcon />
              <p>
                <strong>{totals.expiring === 1 ? "1 exame prestes a vencer" : `${formatNumber(totals.expiring)} exames prestes a vencer`}</strong>
                Vencem nos próximos {ExpiringDays} dias{scope}. Marque já para não ficarem em falta.
              </p>
              <Link href={filtered({ status: "Expiring" })} className="button">
                Ver a vencer
              </Link>
            </div>
          )}

          <section className="compliance-panel" aria-label="Conformidade">
            <Compliance totals={totals} scope={scope} />
            <div className="stat-grid compliance-stats">
              <StatTile label="Vencidos" icon={<AlertIcon />} value={totals.expired} hint="A validade já passou" href={filtered({ status: "Expired" })} />
              <StatTile label="A vencer" icon={<CalendarIcon />} value={totals.expiring} hint={`Nos próximos ${ExpiringDays} dias`} href={filtered({ status: "Expiring" })} />
              <StatTile label="Sem exame" icon={<HardHatIcon />} value={totals.neverExamined} hint="Nunca fizeram exame" href={filtered({ status: "NeverExamined" })} />
              <StatTile label="Aprovados" icon={<CheckIcon />} value={totals.approved} hint="Apto ou apto com restrições" href={filtered({ outcome: "Approved" })} />
              <StatTile label="Reprovados" icon={<ShieldIcon />} value={totals.failed} hint="Inapto ou inapto temporariamente" href={filtered({ outcome: "Failed" })} />
            </div>
          </section>
        </>
      )}

      <StatusTabs
        basePath={basePath}
        params={params}
        value={status}
        allLabel="Todos"
        label="Situação"
        options={[
          { value: "Expired", label: "Vencidos" },
          { value: "Expiring", label: `A vencer (${ExpiringDays} dias)` },
          { value: "NeverExamined", label: "Sem exame" },
          { value: "NonCompliant", label: "Em falta" },
          { value: "Valid", label: "Válidos" },
        ]}
      />

      <section className="panel">
        <FilterBar basePath={basePath} q={query.q} searchLabel="Pesquisar trabalhador ou documento">
          {status && <input type="hidden" name="status" value={status} />}
          {query.sort && <input type="hidden" name="sort" value={query.sort} />}
          {companies.ok && companies.value.items.length > 1 && (
            <SelectFilter
              name="companyId"
              label="Empresa"
              value={companyId}
              allLabel="Todas as empresas"
              options={companies.value.items.map((c) => ({ value: c.id, label: c.name }))}
            />
          )}
          <SelectFilter
            name="outcome"
            label="Resultado"
            value={outcome}
            allLabel="Aprovados e reprovados"
            options={ExamOutcomes.map((value) => ({ value, label: ExamOutcomeLabels[value] }))}
          />
        </FilterBar>

        {!result.ok ? (
          <ErrorState error={result.error} />
        ) : result.value.items.length === 0 ? (
          <EmptyState title={status || outcome || query.q ? "Nenhum trabalhador com estes filtros." : "Ainda não há trabalhadores activos."}>
            {status === "Expired" || status === "NonCompliant" ? "Todos os trabalhadores têm o exame em dia." : null}
          </EmptyState>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <caption className="visually-hidden">Situação do exame de cada trabalhador activo</caption>
                <thead>
                  <tr>
                    <SortHeader label="Trabalhador" field="workerName" basePath={basePath} params={params} />
                    <SortHeader label="Empresa" field="companyName" basePath={basePath} params={params} />
                    <SortHeader label="Situação" field="urgency" basePath={basePath} params={params} />
                    <SortHeader label="Válido até" field="validUntil" basePath={basePath} params={params} />
                    <th scope="col">Resultado</th>
                    <th scope="col">Último exame</th>
                    <th scope="col">Próximo exame</th>
                  </tr>
                </thead>
                <tbody>
                  {result.value.items.map((row) => (
                    <Row key={row.workerId} row={row} canRequest={canRequest} />
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={result.value} basePath={basePath} params={params} />
          </>
        )}
      </section>
    </>
  );
}

function Compliance({ totals, scope }: { readonly totals: SurveillanceTotals; readonly scope: string }) {
  const level = complianceLevel(totals.compliancePercent);
  const missing = totals.expired + totals.neverExamined;
  const label = level === "good" ? "Boa" : level === "warning" ? "A melhorar" : "Crítica";
  return (
    <div className={`compliance compliance-${level}`}>
      <span className="stat-label">
        <ShieldIcon />
        Conformidade{scope}
      </span>
      <span className="compliance-value">
        {totals.activeWorkers > 0 ? `${totals.compliancePercent}%` : "—"} <span className="compliance-level">{label}</span>
      </span>
      <span
        className="compliance-bar"
        role="img"
        aria-label={`${totals.compliancePercent}% dos trabalhadores activos em conformidade`}
      >
        <span style={{ width: `${Math.max(0, Math.min(100, totals.compliancePercent))}%` }} />
      </span>
      <span className="stat-hint">
        {formatNumber(totals.activeWorkers - missing)} de {formatNumber(totals.activeWorkers)} trabalhadores activos com o exame em dia.
        {missing > 0
          ? ` Em falta: ${formatNumber(totals.expired)} vencidos e ${formatNumber(totals.neverExamined)} sem exame.`
          : " Ninguém em falta."}
      </span>
    </div>
  );
}

function Row({ row, canRequest }: { readonly row: SurveillanceRow; readonly canRequest: boolean }) {
  const tone = row.status === "Expired" || row.status === "NeverExamined" ? "badge-danger" : row.status === "Expiring" ? "badge-warning" : "badge-success";
  return (
    <tr>
      <td>
        <Link href={`/trabalhadores/${row.workerId}`} className="cell-title">
          {row.workerName}
        </Link>
        <span className="cell-sub">{[row.documentNumber, row.jobTitle].filter(Boolean).join(" · ") || "—"}</span>
      </td>
      <td>{row.companyName}</td>
      <td>
        <span className={`badge ${tone}`}>{SurveillanceStatusLabels[row.status]}</span>
        {row.status !== "NeverExamined" && row.daysToExpiry !== null && <span className="cell-sub">{expiryText(row.daysToExpiry)}</span>}
      </td>
      <td>{row.validUntil ? formatDateOnly(row.validUntil) : "—"}</td>
      <td>
        {row.outcome ? (
          <>
            <span className={`badge ${row.outcome === "Approved" ? "badge-success" : "badge-danger"}`}>{ExamOutcomeLabels[row.outcome]}</span>
            <span className="cell-sub">
              {row.aptitude ? AptitudeLabels[row.aptitude] : ""}
              {row.restrictions ? `: ${row.restrictions}` : ""}
            </span>
          </>
        ) : (
          "—"
        )}
      </td>
      <td>
        {row.lastExamId && row.lastCompletedAt ? (
          <>
            <Link href={`/exames/${row.lastExamId}`}>
              <DateTime value={row.lastCompletedAt} />
            </Link>
            <span className="cell-sub">
              {row.lastKind ? ExamKindLabels[row.lastKind] : ""}
              {row.hasDocument ? " · com comprovativo" : " · sem comprovativo"}
            </span>
          </>
        ) : (
          "—"
        )}
      </td>
      <td>
        {row.nextExamId && row.nextScheduledFor ? (
          <Link href={`/exames/${row.nextExamId}`}>
            Marcado: <DateTime value={row.nextScheduledFor} />
          </Link>
        ) : row.hasPendingRequest ? (
          <span className="badge badge-neutral">Pedido, a aguardar marcação</span>
        ) : !row.compliant || row.status === "Expiring" ? (
          canRequest ? (
            <Link href={`/exames/novo?workerId=${encodeURIComponent(row.workerId)}`} className="button button-small">
              <InboxIcon />
              Pedir exame
            </Link>
          ) : (
            <span className="muted">Por pedir</span>
          )
        ) : (
          "—"
        )}
      </td>
    </tr>
  );
}

function hrefFor(basePath: string, base: Record<string, string | undefined>, changes: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...base, ...changes })) {
    if (value) search.set(key, value);
  }
  const text = search.toString();
  return text ? `${basePath}?${text}` : basePath;
}
