import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { PageHeader } from "@/ui/listing";
import { OpenTicketForm } from "@/ui/ticket-forms";
import { requireUser } from "../../../_lib/session";
import { openTicketAction } from "../actions";

export const metadata: Metadata = { title: "Novo pedido de suporte" };

export default async function NewTicketPage() {
  const user = await requireUser();
  if (!can(user, Permissions.SupportTicketsCreate)) {
    redirect("/pedidos");
  }

  return (
    <>
      <PageHeader title="Novo pedido de suporte" description="Descreva o problema ou a dúvida. A equipa de suporte responde nesta área e recebe-a por ordem de prioridade." />
      <section className="card">
        <OpenTicketForm action={openTicketAction} />
      </section>
    </>
  );
}
