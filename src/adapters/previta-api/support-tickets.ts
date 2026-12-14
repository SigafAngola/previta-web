import type { PageQuery } from "@/core/shared/paging";
import { ok, type Result } from "@/core/shared/result";
import type { NewTicket, TicketCounts, TicketDetail, TicketListFilters, TicketMessage, TicketReply, TicketRepository, TicketSummary } from "@/core/support/ticket";
import { toPage, type PagedResultDto } from "./dtos";
import type { PrevitaHttpClient } from "./http-client";

interface TicketSummaryDto {
  id: string;
  number: number;
  tenantId: string;
  subject: string;
  category: string;
  area: string;
  priority: string;
  status: string;
  requesterName: string | null;
  assigneeUserId: string | null;
  assigneeName: string | null;
  lastActivityAt: string;
  createdAt: string;
  version: number;
}

interface TicketMessageDto {
  id: string;
  authorName: string | null;
  authorRole: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
}

interface TicketDetailDto {
  ticket: TicketSummaryDto;
  viewerRole: string;
  allowedStatuses: string[];
  messages: TicketMessageDto[];
}

interface TicketCountsDto {
  total: number;
  byStatus: Record<string, number>;
}

function map<TIn, TOut>(result: Result<TIn>, mapper: (value: TIn) => TOut): Result<TOut> {
  return result.ok ? ok(mapper(result.value)) : result;
}

const toSummary = (dto: TicketSummaryDto): TicketSummary => ({
  id: dto.id,
  number: dto.number,
  tenantId: dto.tenantId,
  subject: dto.subject,
  category: dto.category,
  area: dto.area,
  priority: dto.priority,
  status: dto.status,
  requesterName: dto.requesterName,
  assigneeUserId: dto.assigneeUserId,
  assigneeName: dto.assigneeName,
  lastActivityAt: new Date(dto.lastActivityAt),
  createdAt: new Date(dto.createdAt),
  version: dto.version,
});

const toMessage = (dto: TicketMessageDto): TicketMessage => ({
  id: dto.id,
  authorName: dto.authorName,
  authorRole: dto.authorRole,
  body: dto.body,
  isInternal: dto.isInternal,
  createdAt: new Date(dto.createdAt),
});

const toDetail = (dto: TicketDetailDto): TicketDetail => ({
  ticket: toSummary(dto.ticket),
  viewerRole: dto.viewerRole,
  allowedStatuses: dto.allowedStatuses,
  messages: dto.messages.map(toMessage),
});

const path = (id: string) => `/support/tickets/${encodeURIComponent(id)}`;

/** Adaptador da porta TicketRepository: /api/v1/support/tickets. */
export class ApiTicketRepository implements TicketRepository {
  constructor(private readonly http: PrevitaHttpClient) {}

  async list(query: PageQuery, filters: TicketListFilters) {
    const result = await this.http.get<PagedResultDto<TicketSummaryDto>>("/support/tickets", {
      page: query.page,
      pageSize: query.pageSize,
      sort: query.sort,
      q: query.q,
      status: filters.status,
      mine: filters.mine ? "true" : undefined,
    });
    return map(result, (dto) => toPage(dto, toSummary));
  }

  async counts() {
    return map(await this.http.get<TicketCountsDto>("/support/tickets/counts"), (dto): TicketCounts => ({ total: dto.total, byStatus: dto.byStatus ?? {} }));
  }

  async get(id: string) {
    return map(await this.http.get<TicketDetailDto>(path(id)), toDetail);
  }

  async open(ticket: NewTicket) {
    return map(await this.http.post<TicketDetailDto>("/support/tickets", ticket), toDetail);
  }

  async reply(id: string, reply: TicketReply) {
    return map(await this.http.post<TicketMessageDto>(`${path(id)}/messages`, reply), toMessage);
  }

  async changeStatus(id: string, status: string) {
    return map(await this.http.put<TicketDetailDto>(`${path(id)}/status`, { status }), toDetail);
  }

  async changePriority(id: string, priority: string) {
    return map(await this.http.put<TicketDetailDto>(`${path(id)}/priority`, { priority }), toDetail);
  }
}
