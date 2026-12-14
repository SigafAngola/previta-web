import { describe, expect, it, vi } from "vitest";
import { ok } from "@/core/shared/result";
import {
  makeOpenTicket,
  makeReplyToTicket,
  statusLabel,
  validateNewTicket,
  type TicketDetail,
  type TicketMessage,
  type TicketRepository,
} from "@/core/support/ticket";

const valid = { subject: "  Não consigo entrar  ", message: " Dá erro ao entrar. ", category: "Problem", priority: "Normal", area: "Account" };

function repository(): TicketRepository {
  return {
    list: vi.fn(),
    counts: vi.fn(),
    get: vi.fn(),
    open: vi.fn(async () => ok({} as TicketDetail)),
    reply: vi.fn(async () => ok({} as TicketMessage)),
    changeStatus: vi.fn(),
    changePriority: vi.fn(),
  };
}

describe("pedidos de suporte", () => {
  it("valida assunto, mensagem e escolhas conhecidas", () => {
    expect(validateNewTicket(valid)).toBeNull();
    const errors = validateNewTicket({ subject: " ", message: "", category: "XPTO", priority: "Max", area: "Nada" });
    expect(Object.keys(errors ?? {}).sort()).toEqual(["area", "category", "message", "priority", "subject"]);
    expect(validateNewTicket({ ...valid, subject: "x".repeat(201) })).toHaveProperty("subject");
  });

  it("abre o pedido com o texto aparado e não chama a API quando é inválido", async () => {
    const tickets = repository();
    const open = makeOpenTicket({ tickets });

    await open(valid);
    expect(tickets.open).toHaveBeenCalledWith({ ...valid, subject: "Não consigo entrar", message: "Dá erro ao entrar." });

    const invalid = await open({ ...valid, message: "  " });
    expect(invalid.ok).toBe(false);
    expect(tickets.open).toHaveBeenCalledTimes(1);
  });

  it("responde só com texto e mantém a indicação de nota interna", async () => {
    const tickets = repository();
    const reply = makeReplyToTicket({ tickets });

    expect((await reply("t1", { body: "   ", internal: false })).ok).toBe(false);
    await reply("t1", { body: " Já vimos. ", internal: true });
    expect(tickets.reply).toHaveBeenCalledWith("t1", { body: "Já vimos.", internal: true });
  });

  it("mostra os estados em português e deixa passar estados desconhecidos", () => {
    expect(statusLabel("WaitingOnRequester")).toBe("A aguardar resposta");
    expect(statusLabel("Novo")).toBe("Novo");
  });
});
