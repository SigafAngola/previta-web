import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { pageQueryFrom } from "@/core/shared/paging";
import { ErrorReportSortFields, errorSide, normalizeReference, type ErrorReport } from "@/core/support/error-report";
import { errorMessage } from "@/ui/error-messages";
import { ArrowRightIcon, SearchIcon } from "@/ui/icons";
import { DateTime, EmptyState, ErrorState, FilterBar, PageHeader, Pagination, SortHeader } from "@/ui/listing";
import { supportHint } from "@/ui/support-hints";
import { checked, requireUser } from "../../_lib/session";

export const metadata: Metadata = { title: "Suporte" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

const basePath = "/suporte";

/**
 * O utilizador vê "Referência: …" numa mensagem de erro; o administrador cola-a aqui e vê o que aconteceu,
 * a quem e porquê. Lista também os erros recentes da organização.
 */
export default async function SupportPage({ searchParams }: Props) {
  const [user, raw] = await Promise.all([requireUser(), searchParams]);
  if (!can(user, Permissions.SupportRead)) {
    redirect("/");
  }

  const app = container();
  const ref = typeof raw.ref === "string" ? raw.ref : "";
  const query = pageQueryFrom(raw, ErrorReportSortFields);
  const params = { q: query.q, sort: query.sort, page: query.page > 1 ? String(query.page) : undefined };
  const [found, recent] = await Promise.all([
    ref ? app.findErrorReport(ref).then(checked) : null,
    app.listErrorReports(query).then(checked),
  ]);

  return (
    <>
      <PageHeader title="Suporte" description="Encontre um erro pela referência que o utilizador recebeu, para o ajudar." />

      <section className="card">
        <form action={basePath} className="reference-search" role="search">
          <div className="field">
            <label htmlFor="ref">Referência do erro</label>
            <div className="input-group has-icon">
              <span className="input-icon" aria-hidden="true">
                <SearchIcon />
              </span>
              <input id="ref" name="ref" defaultValue={ref} maxLength={80} placeholder="ex.: c29aa4bc61f554105e9eabb724ade0a5" autoComplete="off" spellCheck={false} />
            </div>
            <p className="field-hint">Aparece por baixo das mensagens de erro, como «Referência: …». Pode colar a linha inteira.</p>
          </div>
          <button type="submit" className="button button-primary">
            Procurar
          </button>
        </form>
      </section>

      {found &&
        (found.ok ? (
          <ReportCard report={found.value} />
        ) : found.error.status === 404 ? (
          <div className="alert alert-info" role="status">
            <p>
              Não há nenhum erro com a referência <span className="mono">{normalizeReference(ref)}</span>.
            </p>
            <p className="muted">
              Confirme que a copiou inteira. Aparecem os erros da sua organização, dos seus membros e os anónimos (por exemplo, um
              login com um email sem conta); os de outras organizações nunca.
            </p>
          </div>
        ) : (
          <ErrorState error={found.error} />
        ))}

      <section className="panel">
        <h2 className="panel-title">Erros recentes</h2>
        <FilterBar basePath={basePath} q={query.q} searchLabel="Pesquisar referência, código, caminho ou email">
          {query.sort && <input type="hidden" name="sort" value={query.sort} />}
        </FilterBar>

        {!recent.ok ? (
          <ErrorState error={recent.error} />
        ) : recent.value.items.length === 0 ? (
          <EmptyState title={query.q ? "Nenhum erro corresponde à pesquisa." : "Sem erros registados. Bom sinal."} />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <caption className="visually-hidden">Erros recentes</caption>
                <thead>
                  <tr>
                    <SortHeader label="Quando" field="occurredAt" basePath={basePath} params={params} />
                    <th scope="col">Referência</th>
                    <th scope="col">Utilizador</th>
                    <SortHeader label="Código" field="code" basePath={basePath} params={params} />
                    <th scope="col">Pedido</th>
                    <th scope="col" className="cell-actions">
                      Opções
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recent.value.items.map((report) => (
                    <tr key={report.id}>
                      <td>
                        <DateTime value={report.occurredAt} precise />
                      </td>
                      <td className="mono">
                        <Link href={`${basePath}?ref=${report.reference}`} className="cell-title">
                          {report.reference.slice(0, 12)}…
                        </Link>
                      </td>
                      <td>{report.userDisplayName ?? report.userEmail ?? <span className="muted">Anónimo</span>}</td>
                      <td>
                        <span className={`badge ${errorSide(report.status) === "server" ? "badge-danger" : "badge-neutral"}`}>{report.status}</span>{" "}
                        <span className="mono">{report.code}</span>
                      </td>
                      <td className="mono muted">
                        {report.method} {report.path}
                      </td>
                      <td className="cell-actions">
                        <Link href={`${basePath}?ref=${report.reference}`} className="icon-button" aria-label={`Ver o erro ${report.reference}`} title="Ver">
                          <ArrowRightIcon />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={recent.value} basePath={basePath} params={params} />
          </>
        )}
      </section>
    </>
  );
}

function ReportCard({ report }: { readonly report: ErrorReport }) {
  const hint = supportHint(report.code);
  const title = errorMessage({ code: report.code, message: report.message });
  return (
    <section className="card report" aria-label="Erro encontrado">
      <div className="card-heading">
        <h2>{title}</h2>
        <span className={`badge ${errorSide(report.status) === "server" ? "badge-danger" : "badge-neutral"}`}>HTTP {report.status}</span>
      </div>
      {hint && <p className="report-hint">{hint}</p>}
      <dl className="details">
        <dt>Referência</dt>
        <dd className="mono">{report.reference}</dd>
        <dt>Quando</dt>
        <dd>
          <DateTime value={report.occurredAt} precise />
        </dd>
        <dt>Utilizador</dt>
        <dd>
          {report.userDisplayName ? `${report.userDisplayName} · ${report.userEmail}` : (report.userEmail ?? "Anónimo (sem conta nem sessão)")}
        </dd>
        <dt>Código</dt>
        <dd className="mono">{report.code}</dd>
        {report.message !== title && (
          <>
            <dt>Mensagem da API</dt>
            <dd>{report.message}</dd>
          </>
        )}
        {report.note && (
          <>
            <dt>Nota interna</dt>
            <dd>{report.note}</dd>
          </>
        )}
        <dt>Pedido</dt>
        <dd className="mono">
          {report.method} {report.path}
        </dd>
      </dl>
    </section>
  );
}
