"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { formStateFrom, type FormState } from "@/ui/form-state";
import { text } from "../../_lib/form-data";
import { redirectOnAuthError } from "../../_lib/session";

export async function openTicketAction(_previous: FormState, form: FormData): Promise<FormState> {
  const input = {
    subject: text(form, "subject"),
    message: text(form, "message"),
    category: text(form, "category"),
    priority: text(form, "priority") || "Normal",
    area: text(form, "area") || "General",
  };
  const result = await container().openTicket(input);

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, input);
  }
  redirect(`/pedidos/${result.value.ticket.id}?aberto=1`);
}

export async function replyToTicketAction(_previous: FormState, form: FormData): Promise<FormState> {
  const ticketId = text(form, "ticketId");
  const input = { body: text(form, "body"), internal: text(form, "internal") === "on" };
  const result = await container().replyToTicket(ticketId, input);

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error, { body: input.body });
  }
  revalidatePath(`/pedidos/${ticketId}`);
  redirect(`/pedidos/${ticketId}?respondido=1`);
}

export async function changeTicketStatusAction(_previous: FormState, form: FormData): Promise<FormState> {
  const ticketId = text(form, "ticketId");
  const result = await container().changeTicketStatus(ticketId, text(form, "status"));

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error);
  }
  revalidatePath(`/pedidos/${ticketId}`);
  redirect(`/pedidos/${ticketId}?estado=1`);
}

export async function changeTicketPriorityAction(_previous: FormState, form: FormData): Promise<FormState> {
  const ticketId = text(form, "ticketId");
  const result = await container().changeTicketPriority(ticketId, text(form, "priority"));

  if (!result.ok) {
    redirectOnAuthError(result.error);
    return formStateFrom(result.error);
  }
  revalidatePath(`/pedidos/${ticketId}`);
  redirect(`/pedidos/${ticketId}?prioridade=1`);
}
