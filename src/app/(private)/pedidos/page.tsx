import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { filterFrom, pageQueryFrom } from "@/core/shared/paging";
import { areaLabel, priorityLabel, TicketSortFields, TicketStatuses, TicketStatusLabels } from "@/core/support/ticket";
import { PlusIcon } from "@/ui/icons";
import { DateTime, EmptyState, ErrorState, FilterBar, PageHeader, Pagination, SortHeader, StatusTabs } from "@/ui/listing";
import { TicketStatusBadge } from "@/ui/ticket-badge";
import { checked, requireUser } from "../../_lib/session";

export const metadata: Metadata = { title: "Pedidos de suporte" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

const basePath = "/pedidos";

/** Pedidos de suporte: cada membro vê os seus; a equipa de suporte da organização e a da PREVITA vêem e respondem a todos. */
export default async function TicketsPage({ searchParams }: Props) {
  const [user, raw] = await Promise.all([requireUser(), searchParams]);
  const canOpen = can(user, Permissions.SupportTicketsCreate);
  const isAgent = can(user, Permissions.SupportTicketsManage) || can(user, Permissions.SupportTicketsManageAll);
  if (!canOpen && !isAgent) {
    redirect("/");
  }

  const app = container();
  const query = pageQueryFrom(raw, TicketSortFields);
  const status = filterFrom(raw, "status", TicketStatuses);
  const mine = raw.mine === "true";
  const params = {
    q: query.q,
    sort: query.sort,
    status,
    mine: mine ? "true" : undefined,
    page: query.page > 1 ? String(query.page) : undefined,
  };
  const [result, counts] = await Promise.all([app.listTickets(query, { status, mine }).then(checked), app.countTickets()]);
  const count = (key?: string) => (counts.ok ? (key ? (counts.value.byStatus[key] ?? 0) : counts.value.total) : undefined);
  const withCount = (label: string, value?: number) => (value === undefined ? label : `${label} (${value})`);

  return (
    <>
      <PageHeader
        title="Pedidos de suporte"
        description={
          isAgent
            ? "Pedidos de ajuda dos membros. Responda, mude o estado e a prioridade; notas internas só a equipa de suporte vê."
            : "Peça ajuda à equipa de suporte e acompanhe as respostas."
        }
        actions={
          canOpen && (
            <Link href="/pedidos/novo" className="button button-primary">
              <PlusIcon /> Novo pedido
            </Link>
          )
        }
      />

      <StatusTabs
        basePath={basePath}
        params={params}
        value={status}
        allLabel={withCount("Todos", count())}
        label="Filtrar por estado"
        options={TicketStatuses.map((value) => ({ value, label: withCount(TicketStatusLabels[value], count(value)) }))}
      />

      <FilterBar basePath={basePath} q={query.q} searchLabel="Pesquisar pelo assunto ou número (ex.: 1024)">
        {status && <input type="hidden" name="status" value={status} />}
        {isAgent && (
          <label className="checkbox">
            <input type="checkbox" name="mine" value="true" defaultChecked={mine} /> Só os que eu abri
          </label>
        )}
      </FilterBar>

      <section className="card">
        {!result.ok ? (
          <ErrorState error={result.error} />
        ) : result.value.items.length === 0 ? (
          <EmptyState title="Sem pedidos">{canOpen ? "Quando precisar de ajuda, abra um pedido: a equipa de suporte responde aqui." : "Não há pedidos com estes filtros."}</EmptyState>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <SortHeader label="N.º" field="number" basePath={basePath} params={params} />
                    <SortHeader label="Assunto" field="subject" basePath={basePath} params={params} />
                    <SortHeader label="Estado" field="status" basePath={basePath} params={params} />
                    <SortHeader label="Prioridade" field="priority" basePath={basePath} params={params} />
                    <th scope="col">Área</th>
                    {isAgent && <th scope="col">Pedido por</th>}
                    <SortHeader label="Última actividade" field="lastActivityAt" basePath={basePath} params={params} />
                  </tr>
                </thead>
                <tbody>
                  {result.value.items.map((ticket) => (
                    <tr key={ticket.id}>
                      <td>#{ticket.number}</td>
                      <td>
                        <Link href={`/pedidos/${ticket.id}`}>{ticket.subject}</Link>
                      </td>
                      <td>
                        <TicketStatusBadge status={ticket.status} />
                      </td>
                      <td>{priorityLabel(ticket.priority)}</td>
                      <td>{areaLabel(ticket.area)}</td>
                      {isAgent && <td>{ticket.requesterName ?? "—"}</td>}
                      <td>
                        <DateTime value={ticket.lastActivityAt} />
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
