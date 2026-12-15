import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { AptitudeLabels, ExamKindLabels, ExamStatuses, ExamStatusLabels, type ExamStatus } from "@/core/clinical/exam";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { pageQueryFrom } from "@/core/shared/paging";
import { ArrowRightIcon, PlusIcon } from "@/ui/icons";
import { DateTime, EmptyState, ErrorState, FilterBar, PageHeader, Pagination, SortHeader, StatusTabs } from "@/ui/listing";
import { checked, requireUser } from "../../_lib/session";

export const metadata: Metadata = { title: "Exames" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ExamsPage({ searchParams }: Props) {
  const [user, raw] = await Promise.all([requireUser(), searchParams]);
  if (!can(user, Permissions.ClinicalExamsRead)) {
    redirect("/");
  }

  const basePath = "/exames";
  const query = pageQueryFrom(raw, ["createdAt", "scheduledFor", "validUntil", "workerName"] as const);
  const status = typeof raw.status === "string" && (ExamStatuses as readonly string[]).includes(raw.status) ? (raw.status as ExamStatus) : undefined;
  const params = { q: query.q, sort: query.sort, status, page: query.page > 1 ? String(query.page) : undefined };
  // Os exames fora da data (aptidão vencida ou marcação passada) ficam no histórico, para não se misturarem com os actuais.
  const result = checked(await container().listExams({ ...query, status, validity: "Current" }));
  // Corpo clínico: atalhos para marcar os pedidos e realizar os exames marcados.
  const canSchedule = can(user, Permissions.ClinicalExamsSchedule);
  const canPerform = can(user, Permissions.ClinicalResultsWrite) || can(user, Permissions.ClinicalAptitudeIssue);

  return (
    <>
      <PageHeader
        title="Exames"
        description="Pedidos clínicos e ficha de aptidão dos trabalhadores."
        actions={
          <>
            <Link href="/exames/historico" className="button">Histórico (fora da data)</Link>
            {can(user, Permissions.ClinicalExamsManage) && <Link href="/exames/novo" className="button button-primary"><PlusIcon />Solicitar exame</Link>}
          </>
        }
      />
      <StatusTabs
        basePath={basePath}
        params={params}
        value={status}
        allLabel="Todos"
        label="Estado do exame"
        options={[
          { value: "Requested", label: "Por marcar" },
          { value: "Scheduled", label: "Marcados" },
          { value: "Completed", label: "Concluídos" },
          { value: "Cancelled", label: "Cancelados" },
        ]}
      />
      <section className="panel">
        <FilterBar basePath={basePath} q={query.q} searchLabel="Pesquisar trabalhador, empresa ou documento">
          {query.sort && <input type="hidden" name="sort" value={query.sort} />}
          {status && <input type="hidden" name="status" value={status} />}
        </FilterBar>

        {!result.ok ? (
          <ErrorState error={result.error} />
        ) : result.value.items.length === 0 ? (
          <EmptyState title="Não há exames actuais.">
            <p className="muted">Os exames fora da data estão no <Link href="/exames/historico">histórico</Link>.</p>
          </EmptyState>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <caption className="visually-hidden">Exames de medicina do trabalho</caption>
                <thead>
                  <tr>
                    <SortHeader label="Trabalhador" field="workerName" basePath={basePath} params={params} />
                    <th scope="col">Empresa</th>
                    <th scope="col">Motivo</th>
                    <th scope="col">Estado</th>
                    <SortHeader label="Agendado" field="scheduledFor" basePath={basePath} params={params} />
                    <th scope="col">Aptidão</th>
                    <th scope="col" className="cell-actions">Opções</th>
                  </tr>
                </thead>
                <tbody>
                  {result.value.items.map((exam) => (
                    <tr key={exam.id}>
                      <td>
                        <Link href={`/exames/${exam.id}`} className="cell-title">{exam.workerName}</Link>
                      </td>
                      <td>{exam.companyName}</td>
                      <td>{ExamKindLabels[exam.kind]}</td>
                      <td>{ExamStatusLabels[exam.status]}</td>
                      <td>{exam.scheduledFor ? <DateTime value={exam.scheduledFor} /> : "—"}</td>
                      <td>{exam.aptitude ? AptitudeLabels[exam.aptitude] : "—"}</td>
                      <td className="cell-actions">
                        {exam.status === "Requested" && canSchedule && (
                          <Link href={`/exames/${exam.id}#agendamento`} className="button button-small">Marcar</Link>
                        )}
                        {exam.status === "Scheduled" && canPerform && (
                          <Link href={`/exames/${exam.id}#realizar`} className="button button-small button-primary">Realizar</Link>
                        )}
                        <Link href={`/exames/${exam.id}`} className="icon-button" aria-label={`Abrir exame de ${exam.workerName}`} title="Abrir">
                          <ArrowRightIcon />
                        </Link>
                      </td>
                    </tr>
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
