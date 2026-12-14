import { statusLabel } from "@/core/support/ticket";

/** Estado do pedido: a tratar (destaque), à espera do requerente (neutro), resolvido ou fechado (sucesso). */
export function TicketStatusBadge({ status }: { readonly status: string }) {
  const tone = status === "Resolved" || status === "Closed" ? "badge-success" : status === "WaitingOnRequester" ? "badge-neutral" : "badge-danger";
  return <span className={`badge ${tone}`}>{statusLabel(status)}</span>;
}
