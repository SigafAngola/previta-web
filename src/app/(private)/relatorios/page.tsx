import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { AptitudeLabels, ExamKindLabels, ExamStatuses, ExamStatusLabels, type ExamKind } from "@/core/clinical/exam";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { MaxPageSize } from "@/core/shared/paging";
import { needingExam, percentOf, type ClinicalTotals } from "@/core/statistics/overview";
import { ColumnChart, EmptyChart, RankedBars, StatTile, formatNumber } from "@/ui/charts";
import { DashCard } from "@/ui/dash-card";
import { errorMessage } from "@/ui/error-messages";
import { ActivityIcon, AlertIcon, CalendarIcon, DownloadIcon, HardHatIcon, InboxIcon, ShieldIcon, UploadIcon } from "@/ui/icons";
import { ErrorState, PageHeader } from "@/ui/listing";
import { ReportSend } from "@/ui/report-send";
import { checked, requireUser } from "../../_lib/session";
import { sendReportAction } from "./actions";

export const metadata: Metadata = { title: "Relatórios" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

const monthShort = new Intl.DateTimeFormat("pt-PT", { month: "short", timeZone: "UTC" });
const monthLong = new Intl.DateTimeFormat("pt-PT", { month: "long", year: "numeric", timeZone: "UTC" });
const updatedFormat = new Intl.DateTimeFormat("pt-PT", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Luanda" });

export default async function ReportsPage({ searchParams }: Props) {
  const [user, query] = await Promise.all([requireUser(), searchParams]);
  if (!can(user, Permissions.ClinicalExamsRead)) {
    redirect("/");
  }

  const [stats, companies] = await Promise.all([
    container().getStatistics().then(checked),
    container().listCompanies({ page: 1, pageSize: MaxPageSize, sort: "name" }).then(checked),
  ]);
  const error = typeof query.erro === "string" ? query.erro : null;

  return (
    <>
      <PageHeader
        title="Relatórios e estatísticas"
        description="O que a clínica faz aos trabalhadores, em números: vigilância, aptidão e exames. Exporte os relatórios para Excel ou para apresentar à Inspecção Geral do Trabalho (IGT), ou envie-os por email."
      />
      {error && (
        <div className="banner banner-danger" role="alert">
          <AlertIcon />
          <p>
            <strong>Não foi possível exportar.</strong>
            {errorMessage({ code: error, message: "Tente de novo ou escolha outros filtros." })}
          </p>
        </div>
      )}

      {!stats.ok ? (
        <ErrorState error={stats.error} />
      ) : stats.value.clinical === null ? (
        <section className="panel">
          <p className="muted">O seu papel não dá acesso às estatísticas clínicas.</p>
        </section>
      ) : (
        <Clinical clinical={stats.value.clinical} scoped={stats.value.scoped} />
      )}

      <section className="panel report-export" aria-labelledby="export-title">
        <h2 className="panel-title" id="export-title">Exportar ou enviar relatórios</h2>
        <p className="muted">
          Ficheiros CSV que abrem no Excel. Levam a aptidão, as restrições e a validade, nunca resultados nem notas clínicas.
          {stats.ok && stats.value.scoped ? " Só incluem as suas empresas." : ""} Descarregue o ficheiro ou envie-o por email para si, para a empresa ou para outro endereço. Cada exportação e cada envio ficam registados na auditoria.
        </p>
        <div className="report-export-grid">
          <form method="get" action="/relatorios/exportar/mapa-de-aptidao" className="card report-form">
            <h3>Mapa de aptidão (IGT)</h3>
            <p className="muted">Um trabalhador activo por linha: situação, aptidão, restrições, validade, último exame, comprovativo e próximo exame marcado.</p>
            <CompanySelect id="map-company" companies={companies.ok ? companies.value.items : []} />
            <div className="report-form-actions">
              <button type="submit" className="button button-primary">
                <DownloadIcon />
                Descarregar mapa de aptidão
              </button>
              <ReportSend action={sendReportAction} report="AptitudeMap" />
            </div>
          </form>

          <form method="get" action="/relatorios/exportar/exames" className="card report-form">
            <h3>Exames realizados e marcados</h3>
            <p className="muted">Um exame por linha. O período conta a data de conclusão, a de marcação ou a do pedido.</p>
            <CompanySelect id="exams-company" companies={companies.ok ? companies.value.items : []} />
            <div className="report-form-row">
              <div className="field">
                <label htmlFor="from">De</label>
                <input id="from" name="from" type="date" />
              </div>
              <div className="field">
                <label htmlFor="to">Até</label>
                <input id="to" name="to" type="date" />
              </div>
            </div>
            <div className="field">
              <label htmlFor="status">Estado</label>
              <select id="status" name="status" defaultValue="">
                <option value="">Todos</option>
                {ExamStatuses.map((status) => (
                  <option key={status} value={status}>
                    {ExamStatusLabels[status]}
                  </option>
                ))}
              </select>
            </div>
            <div className="report-form-actions">
              <button type="submit" className="button button-primary">
                <DownloadIcon />
                Descarregar exames
              </button>
              <ReportSend action={sendReportAction} report="Exams" />
            </div>
          </form>
        </div>
      </section>

      {stats.ok && (
        <p className="updated-at">
          <span className="status-dot">Actualizado às {updatedFormat.format(stats.value.generatedAt)}</span>
        </p>
      )}
    </>
  );
}

function CompanySelect({ id, companies }: { readonly id: string; readonly companies: readonly { readonly id: string; readonly name: string }[] }) {
  return (
    <div className="field">
      <label htmlFor={id}>Empresa</label>
      <select id={id} name="companyId" defaultValue="">
        <option value="">{companies.length === 1 ? companies[0]?.name : "Todas as empresas"}</option>
        {companies.length > 1 &&
          companies.map((company) => (
            <option key={company.id} value={company.id}>
              {company.name}
            </option>
          ))}
      </select>
    </div>
  );
}

function Clinical({ clinical, scoped }: { readonly clinical: ClinicalTotals; readonly scoped: boolean }) {
  const { surveillance, aptitude, exams } = clinical;
  const completedTotal = clinical.completed.reduce((sum, month) => sum + month.count, 0);
  const scope = scoped ? " nas suas empresas" : "";

  return (
    <>
      <section className="stat-grid" aria-label="Indicadores clínicos">
        <StatTile
          label="Conformidade"
          icon={<ShieldIcon />}
          value={surveillance.activeWorkers > 0 ? `${surveillance.compliancePercent}%` : "—"}
          hint={`${formatNumber(surveillance.activeWorkers - needingExam(surveillance))} de ${formatNumber(surveillance.activeWorkers)} trabalhadores activos com o exame em dia${scope}`}
          href="/vigilancia"
        />
        <StatTile
          label="Em falta"
          icon={<HardHatIcon />}
          value={needingExam(surveillance)}
          hint={`${formatNumber(surveillance.expired)} vencidos e ${formatNumber(surveillance.neverExamined)} sem exame`}
          href="/vigilancia?status=NonCompliant"
        />
        <StatTile
          label="A vencer"
          icon={<CalendarIcon />}
          value={surveillance.expiring}
          hint="Nos próximos 30 dias"
          href="/vigilancia?status=Expiring"
        />
        <StatTile
          label="Aprovados / reprovados"
          icon={<ActivityIcon />}
          value={`${formatNumber(surveillance.approved)} / ${formatNumber(surveillance.failed)}`}
          hint="Pelo último exame de cada trabalhador activo"
          href="/vigilancia?outcome=Failed"
        />
        <StatTile
          label="Por marcar"
          icon={<InboxIcon />}
          value={exams.requested}
          hint="Pedidos à espera de data da clínica"
          href="/exames?status=Requested"
        />
        <StatTile
          label="Marcados"
          icon={<ActivityIcon />}
          value={exams.scheduled}
          hint={
            exams.scheduledOverdue > 0
              ? `${formatNumber(exams.scheduledNext7Days)} nos próximos 7 dias · ${formatNumber(exams.scheduledOverdue)} com data passada (no histórico)`
              : `${formatNumber(exams.scheduledNext7Days)} nos próximos 7 dias`
          }
          href="/exames?status=Scheduled"
        />
        <StatTile
          label="Com comprovativo"
          icon={<UploadIcon />}
          value={exams.completed > 0 ? `${percentOf(exams.completedWithDocument, exams.completed)}%` : "—"}
          hint={`${formatNumber(exams.completedWithDocument)} de ${formatNumber(exams.completed)} exames concluídos`}
        />
      </section>

      <div className="dash-grid">
        <DashCard title="Situação dos trabalhadores" subtitle={`Trabalhadores activos pelo último exame concluído${scope}`}>
          {surveillance.activeWorkers === 0 ? (
            <EmptyChart icon={<HardHatIcon />} title="Sem trabalhadores activos." />
          ) : (
            <RankedBars
              title="Situação dos trabalhadores"
              unit="trabalhadores"
              data={[
                { name: "Válido", value: surveillance.upToDate },
                { name: "A vencer (30 dias)", value: surveillance.expiring },
                { name: "Vencido", value: surveillance.expired },
                { name: "Sem exame", value: surveillance.neverExamined },
              ]}
            />
          )}
        </DashCard>

        <DashCard title="Aprovados e reprovados" subtitle="Resultado do último exame de cada trabalhador activo" link={{ href: "/vigilancia?outcome=Failed", label: "Ver reprovados" }}>
          {aptitude.fit + aptitude.fitWithRestrictions + aptitude.temporarilyUnfit + aptitude.unfit === 0 ? (
            <EmptyChart icon={<ShieldIcon />} title="Ainda sem exames concluídos." />
          ) : (
            <RankedBars
              title="Aptidão actual"
              unit="trabalhadores"
              data={[
                { name: `Aprovado: ${AptitudeLabels.Fit.toLowerCase()}`, value: aptitude.fit },
                { name: `Aprovado: ${AptitudeLabels.FitWithRestrictions.toLowerCase()}`, value: aptitude.fitWithRestrictions },
                { name: `Reprovado: ${AptitudeLabels.TemporarilyUnfit.toLowerCase()}`, value: aptitude.temporarilyUnfit },
                { name: `Reprovado: ${AptitudeLabels.Unfit.toLowerCase()}`, value: aptitude.unfit },
              ]}
            />
          )}
        </DashCard>

        <DashCard title="Exames concluídos por mês" subtitle={`Últimos 12 meses: ${formatNumber(completedTotal)} exames`} link={{ href: "/exames?status=Completed", label: "Ver exames" }}>
          {completedTotal === 0 ? (
            <EmptyChart icon={<InboxIcon />} title="Nenhum exame concluído nos últimos 12 meses." />
          ) : (
            <ColumnChart
              title="Exames concluídos por mês"
              unit="exames"
              series={[{ name: "Concluídos", tone: "series-1" }]}
              labelIndex={clinical.completed.length - 1}
              data={clinical.completed.map((month) => {
                const date = new Date(`${month.month}T00:00:00Z`);
                return { key: month.month, label: monthShort.format(date).replace(".", ""), fullLabel: monthLong.format(date), values: [month.count] };
              })}
            />
          )}
        </DashCard>

        <DashCard title="Exames por motivo" subtitle="Concluídos nos últimos 12 meses">
          {clinical.completedByKind.length === 0 ? (
            <EmptyChart icon={<InboxIcon />} title="Nenhum exame concluído nos últimos 12 meses." />
          ) : (
            <RankedBars
              title="Exames por motivo"
              unit="exames"
              data={clinical.completedByKind.map((kind) => ({ name: ExamKindLabels[kind.name as ExamKind] ?? kind.name, value: kind.count }))}
            />
          )}
        </DashCard>
      </div>

      <section className="panel" aria-labelledby="by-company-title">
        <h2 className="panel-title" id="by-company-title">Vigilância por empresa</h2>
        {clinical.byCompany.length === 0 ? (
          <p className="muted">Ainda sem trabalhadores activos.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Empresa</th>
                  <th scope="col" className="cell-number">Activos</th>
                  <th scope="col" className="cell-number">Conformidade</th>
                  <th scope="col" className="cell-number">A vencer</th>
                  <th scope="col" className="cell-number">Vencidos</th>
                  <th scope="col" className="cell-number">Sem exame</th>
                  <th scope="col" className="cell-number">Aprovados</th>
                  <th scope="col" className="cell-number">Reprovados</th>
                  <th scope="col" className="cell-number">Pedidos e marcados</th>
                  <th scope="col"><span className="visually-hidden">Exportar</span></th>
                </tr>
              </thead>
              <tbody>
                {clinical.byCompany.map((company) => (
                  <tr key={company.id}>
                    <th scope="row">
                      <Link href={`/empresas/${company.id}`}>{company.name}</Link>
                    </th>
                    <td className="cell-number">{formatNumber(company.activeWorkers)}</td>
                    <td className="cell-number">
                      <Link href={`/vigilancia?companyId=${encodeURIComponent(company.id)}`}>{company.activeWorkers > 0 ? `${company.compliancePercent}%` : "—"}</Link>
                    </td>
                    <td className="cell-number">{formatNumber(company.expiring)}</td>
                    <td className="cell-number">{company.expired > 0 ? <span className="badge badge-danger">{formatNumber(company.expired)}</span> : "0"}</td>
                    <td className="cell-number">{formatNumber(company.neverExamined)}</td>
                    <td className="cell-number">{formatNumber(company.approved)}</td>
                    <td className="cell-number">{formatNumber(company.failed)}</td>
                    <td className="cell-number">{formatNumber(company.pending)}</td>
                    <td>
                      <a className="button" href={`/relatorios/exportar/mapa-de-aptidao?companyId=${encodeURIComponent(company.id)}`}>
                        <DownloadIcon />
                        Mapa
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
