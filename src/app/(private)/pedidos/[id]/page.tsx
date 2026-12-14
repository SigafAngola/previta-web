import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { container } from "@/composition/container";
import { areaLabel, categoryLabel, priorityLabel } from "@/core/support/ticket";
import { DateTime, ErrorState, PageHeader } from "@/ui/listing";
import { Notice } from "@/ui/notice";
import { TicketStatusBadge } from "@/ui/ticket-badge";
import { ReplyTicketForm, TicketPriorityForm, TicketStatusForm } from "@/ui/ticket-forms";
import { checked, requireUser } from "../../../_lib/session";
import { changeTicketPriorityAction, changeTicketStatusAction, replyToTicketAction } from "../actions";

export const metadata: Metadata = { title: "Pedido de suporte" };

type Props = {
  readonly params: Promise<{ id: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function TicketPage({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams, requireUser()]);
  const result = checked(await container().getTicket(id));

  if (!result.ok) {
    if (result.error.status === 404) {
      notFound();
    }
    return (
      <>
        <PageHeader title="Pedido de suporte" />
        <ErrorState error={result.error} />
      </>
    );
  }

  const { ticket, messages, allowedStatuses, viewerRole } = result.value;
  const isAgent = viewerRole === "Agent";
  const closed = ticket.status === "Closed";

  return (
    <>
      <PageHeader
        title={`#${ticket.number} · ${ticket.subject}`}
        actions={
          <Link href="/pedidos" className="button">
            Voltar aos pedidos
          </Link>
        }
      />
      <Notice
        query={query}
        messages={{
          aberto: "Pedido enviado. A equipa de suporte responde aqui.",
          respondido: "Resposta enviada.",
          estado: "Estado actualizado.",
          prioridade: "Prioridade actualizada.",
        }}
      />

      <section className="card">
        <dl className="ticket-meta">
          <div>
            <dt>Estado</dt>
            <dd>
              <TicketStatusBadge status={ticket.status} />
            </dd>
          </div>
          <div>
            <dt>Prioridade</dt>
            <dd>{priorityLabel(ticket.priority)}</dd>
          </div>
          <div>
            <dt>Tipo</dt>
            <dd>{categoryLabel(ticket.category)}</dd>
          </div>
          <div>
            <dt>Área</dt>
            <dd>{areaLabel(ticket.area)}</dd>
          </div>
          <div>
            <dt>Pedido por</dt>
            <dd>{ticket.requesterName ?? "—"}</dd>
          </div>
          <div>
            <dt>Atribuído a</dt>
            <dd>{ticket.assigneeName ?? "Por atribuir"}</dd>
          </div>
          <div>
            <dt>Aberto em</dt>
            <dd>
              <DateTime value={ticket.createdAt} />
            </dd>
          </div>
        </dl>

        {(allowedStatuses.length > 0 || isAgent) && (
          <div className="ticket-actions">
            {allowedStatuses.length > 0 && <TicketStatusForm action={changeTicketStatusAction} ticketId={ticket.id} allowed={allowedStatuses} />}
            {isAgent && !closed && <TicketPriorityForm action={changeTicketPriorityAction} ticketId={ticket.id} current={ticket.priority} />}
          </div>
        )}
      </section>

      <section className="card">
        <h2>Conversa</h2>
        <ol className="ticket-thread">
          {messages.map((message) => (
            <li
              key={message.id}
              className={[
                "ticket-message",
                message.authorRole === "Agent" ? "ticket-message-agent" : "",
                message.isInternal ? "ticket-message-internal" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <header>
                <span>
                  <strong>{message.authorName ?? "Utilizador"}</strong>
                  {message.authorRole === "Agent" ? " · Suporte" : ""}
                  {message.isInternal ? " · Nota interna" : ""}
                </span>
                <DateTime value={message.createdAt} />
              </header>
              <p>{message.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="card">
        <h2>Responder</h2>
        {closed ? (
          <p className="muted">Este pedido está fechado. Se o problema voltar, abra um pedido novo.</p>
        ) : (
          <ReplyTicketForm action={replyToTicketAction} ticketId={ticket.id} isAgent={isAgent} />
        )}
      </section>
    </>
  );
}
