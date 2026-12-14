import { validationError, type FieldErrors } from "../shared/errors";
import type { Page, PageQuery } from "../shared/paging";
import { fail, type Result } from "../shared/result";
import { FieldErrorsBuilder } from "../shared/validation";

export const TicketStatuses = ["Open", "InProgress", "WaitingOnRequester", "Resolved", "Closed"] as const;
export type TicketStatus = (typeof TicketStatuses)[number];

export const TicketPriorities = ["Low", "Normal", "High", "Urgent"] as const;
export type TicketPriority = (typeof TicketPriorities)[number];

export const TicketCategories = ["Question", "Problem", "Incident", "AccessRequest", "FeatureRequest", "Billing", "Other"] as const;
export type TicketCategory = (typeof TicketCategories)[number];

export const TicketAreas = [
  "General",
  "Account",
  "Platform",
  "Organization",
  "Workers",
  "Providers",
  "Scheduling",
  "Clinical",
  "Safety",
  "Compliance",
  "Documents",
  "Billing",
  "Notifications",
  "Integrations",
] as const;
export type TicketArea = (typeof TicketAreas)[number];

export const TicketStatusLabels: Readonly<Record<TicketStatus, string>> = {
  Open: "Aberto",
  InProgress: "Em tratamento",
  WaitingOnRequester: "A aguardar resposta",
  Resolved: "Resolvido",
  Closed: "Fechado",
};

export const TicketPriorityLabels: Readonly<Record<TicketPriority, string>> = {
  Low: "Baixa",
  Normal: "Normal",
  High: "Alta",
  Urgent: "Urgente",
};

export const TicketCategoryLabels: Readonly<Record<TicketCategory, string>> = {
  Question: "Dúvida",
  Problem: "Problema",
  Incident: "Incidente (algo parou)",
  AccessRequest: "Pedido de acesso",
  FeatureRequest: "Sugestão de melhoria",
  Billing: "Facturação e licenças",
  Other: "Outro",
};

export const TicketAreaLabels: Readonly<Record<TicketArea, string>> = {
  General: "Geral",
  Account: "Conta e acesso",
  Platform: "Plataforma",
  Organization: "Organização e empresas",
  Workers: "Trabalhadores",
  Providers: "Prestadores",
  Scheduling: "Agendamentos",
  Clinical: "Área clínica",
  Safety: "Segurança no trabalho",
  Compliance: "Conformidade",
  Documents: "Documentos",
  Billing: "Facturação e licenças",
  Notifications: "Notificações",
  Integrations: "Integrações",
};

export const TicketSortFields = ["number", "subject", "status", "priority", "createdAt", "updatedAt", "lastActivityAt"] as const;

export const TicketSubjectMaxLength = 200;
export const TicketBodyMaxLength = 10_000;

export interface TicketSummary {
  readonly id: string;
  readonly number: number;
  readonly tenantId: string;
  readonly subject: string;
  readonly category: string;
  readonly area: string;
  readonly priority: string;
  readonly status: string;
  readonly requesterName: string | null;
  readonly assigneeUserId: string | null;
  readonly assigneeName: string | null;
  readonly lastActivityAt: Date;
  readonly createdAt: Date;
  readonly version: number;
}

export interface TicketMessage {
  readonly id: string;
  readonly authorName: string | null;
  readonly authorRole: "Requester" | "Agent" | string;
  readonly body: string;
  readonly isInternal: boolean;
  readonly createdAt: Date;
}

/** Ticket com a conversa. `viewerRole` diz se quem vê é o requerente ou um agente (equipa de suporte). */
export interface TicketDetail {
  readonly ticket: TicketSummary;
  readonly viewerRole: "Requester" | "Agent" | string;
  readonly allowedStatuses: readonly string[];
  readonly messages: readonly TicketMessage[];
}

export interface TicketCounts {
  readonly total: number;
  readonly byStatus: Readonly<Record<string, number>>;
}

export interface TicketListFilters {
  readonly status?: TicketStatus;
  readonly mine?: boolean;
}

export interface NewTicket {
  readonly subject: string;
  readonly message: string;
  readonly category: string;
  readonly priority: string;
  readonly area: string;
}

export interface TicketReply {
  readonly body: string;
  readonly internal: boolean;
}

export function validateNewTicket(input: NewTicket): FieldErrors | null {
  const subject = input.subject.trim();
  const message = input.message.trim();
  const errors = new FieldErrorsBuilder()
    .check(subject.length > 0 && subject.length <= TicketSubjectMaxLength, "subject", `Indique o assunto (até ${TicketSubjectMaxLength} caracteres).`)
    .check(message.length > 0 && message.length <= TicketBodyMaxLength, "message", `Descreva o pedido (até ${TicketBodyMaxLength} caracteres).`)
    .check((TicketCategories as readonly string[]).includes(input.category), "category", "Escolha o tipo de pedido.")
    .check((TicketPriorities as readonly string[]).includes(input.priority), "priority", "Escolha a prioridade.")
    .check((TicketAreas as readonly string[]).includes(input.area), "area", "Escolha a área.");
  return errors.hasErrors ? errors.build() : null;
}

export function validateReply(input: TicketReply): FieldErrors | null {
  const body = input.body.trim();
  const errors = new FieldErrorsBuilder().check(body.length > 0 && body.length <= TicketBodyMaxLength, "body", `Escreva a resposta (até ${TicketBodyMaxLength} caracteres).`);
  return errors.hasErrors ? errors.build() : null;
}

/** Porta para os pedidos de suporte (/support/tickets). A API decide o que cada utilizador vê (requerente ou agente). */
export interface TicketRepository {
  list(query: PageQuery, filters: TicketListFilters): Promise<Result<Page<TicketSummary>>>;
  counts(): Promise<Result<TicketCounts>>;
  get(id: string): Promise<Result<TicketDetail>>;
  open(ticket: NewTicket): Promise<Result<TicketDetail>>;
  reply(id: string, reply: TicketReply): Promise<Result<TicketMessage>>;
  changeStatus(id: string, status: string): Promise<Result<TicketDetail>>;
  changePriority(id: string, priority: string): Promise<Result<TicketDetail>>;
}

export function makeListTickets(deps: { tickets: TicketRepository }) {
  return (query: PageQuery, filters: TicketListFilters) => deps.tickets.list(query, filters);
}

export function makeCountTickets(deps: { tickets: TicketRepository }) {
  return () => deps.tickets.counts();
}

export function makeGetTicket(deps: { tickets: TicketRepository }) {
  return (id: string) => deps.tickets.get(id);
}

export function makeOpenTicket(deps: { tickets: TicketRepository }) {
  return async (input: NewTicket): Promise<Result<TicketDetail>> => {
    const invalid = validateNewTicket(input);
    return invalid
      ? fail(validationError(invalid))
      : deps.tickets.open({ ...input, subject: input.subject.trim(), message: input.message.trim() });
  };
}

export function makeReplyToTicket(deps: { tickets: TicketRepository }) {
  return async (id: string, input: TicketReply): Promise<Result<TicketMessage>> => {
    const invalid = validateReply(input);
    return invalid ? fail(validationError(invalid)) : deps.tickets.reply(id, { body: input.body.trim(), internal: input.internal });
  };
}

export function makeChangeTicketStatus(deps: { tickets: TicketRepository }) {
  return (id: string, status: string) => deps.tickets.changeStatus(id, status);
}

export function makeChangeTicketPriority(deps: { tickets: TicketRepository }) {
  return (id: string, priority: string) => deps.tickets.changePriority(id, priority);
}

export function statusLabel(status: string): string {
  return TicketStatusLabels[status as TicketStatus] ?? status;
}

export function priorityLabel(priority: string): string {
  return TicketPriorityLabels[priority as TicketPriority] ?? priority;
}

export function categoryLabel(category: string): string {
  return TicketCategoryLabels[category as TicketCategory] ?? category;
}

export function areaLabel(area: string): string {
  return TicketAreaLabels[area as TicketArea] ?? area;
}
