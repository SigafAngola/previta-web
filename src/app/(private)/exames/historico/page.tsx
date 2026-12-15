import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { AptitudeLabels, ExamKindLabels, ExamStatusLabels, expiredReason } from "@/core/clinical/exam";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { pageQueryFrom } from "@/core/shared/paging";
import { ArrowRightIcon } from "@/ui/icons";
import { DateTime, EmptyState, ErrorState, FilterBar, PageHeader, Pagination, SortHeader } from "@/ui/listing";
import { checked, requireUser } from "../../../_lib/session";

export const metadata: Metadata = { title: "Histórico de exames" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * Histórico: exames fora da data (concluídos com a validade já passada e marcados para um dia que já passou sem
 * serem concluídos). Ficam intactos e inactivos, só de consulta (a API recusa qualquer alteração), e não aparecem
 * na listagem dos exames actuais.
 */
export default async function ExamHistoryPage({ searchParams }: Props) {
  const [user, raw] = await Promise.all([requireUser(), searchParams]);
  if (!can(user, Permissions.ClinicalExamsRead)) {
    redirect("/");
  }

  const basePath = "/exames/historico";
  const query = pageQueryFrom(raw, ["createdAt", "scheduledFor", "validUntil", "workerName"] as const);
  const params = { q: query.q, sort: query.sort, page: query.page > 1 ? String(query.page) : undefined };
  // Por omissão, os mais recentes primeiro.
  const result = checked(await container().listExams({ ...query, sort: query.sort ?? "-createdAt", validity: "Expired" }));

  return (
    <>
      <PageHeader
        title="Histórico de exames"
        description="Exames fora da data (aptidão vencida ou data marcada já passada): ficam guardados tal como estavam, inactivos e só para consulta."
        actions={<Link href="/exames" className="button">Exames actuais</Link>}
      />
      <p className="alert alert-info">
        Estes exames já não contam como actuais e não podem ser alterados, realizados nem cancelados. Para renovar a aptidão ou repetir um exame
        que não se realizou na data marcada, solicite um novo exame.
      </p>
      <section className="panel">
        <FilterBar basePath={basePath} q={query.q} searchLabel="Pesquisar trabalhador ou documento">
          {query.sort && <input type="hidden" name="sort" value={query.sort} />}
        </FilterBar>

        {!result.ok ? (
          <ErrorState error={result.error} />
        ) : result.value.items.length === 0 ? (
          <EmptyState title="Não há exames fora da data." />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <caption className="visually-hidden">Exames fora da data</caption>
                <thead>
                  <tr>
                    <SortHeader label="Trabalhador" field="workerName" basePath={basePath} params={params} />
                    <th scope="col">Empresa</th>
                    <th scope="col">Motivo</th>
                    <th scope="col">Estado</th>
                    <SortHeader label="Agendado" field="scheduledFor" basePath={basePath} params={params} />
                    <th scope="col">Aptidão</th>
                    <th scope="col">Concluído</th>
                    <SortHeader label="Válido até" field="validUntil" basePath={basePath} params={params} />
                    <th scope="col">Situação</th>
                    <th scope="col" className="cell-actions">Opções</th>
                  </tr>
                </thead>
                <tbody>
                  {result.value.items.map((exam) => (
                    <tr key={exam.id} className="row-inactive">
                      <td>
                        <Link href={`/exames/${exam.id}`} className="cell-title">{exam.workerName}</Link>
                      </td>
                      <td>{exam.companyName}</td>
                      <td>{ExamKindLabels[exam.kind]}</td>
                      <td>{ExamStatusLabels[exam.status]}</td>
                      <td>{exam.scheduledFor ? <DateTime value={exam.scheduledFor} /> : "—"}</td>
                      <td>{exam.aptitude ? AptitudeLabels[exam.aptitude] : "—"}</td>
                      <td>{exam.completedAt ? <DateTime value={exam.completedAt} /> : "—"}</td>
                      <td>{exam.validUntil ?? "—"}</td>
                      <td><span className="badge badge-neutral">Inactivo · {expiredReason(exam)?.toLowerCase()}</span></td>
                      <td className="cell-actions">
                        <Link href={`/exames/${exam.id}`} className="icon-button" aria-label={`Consultar exame de ${exam.workerName}`} title="Consultar">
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
