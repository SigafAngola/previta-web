import type {
  Aptitude,
  Exam,
  ExamCompletionPayload,
  ExamDocument,
  ExamItem,
  ExamItemOutcome,
  ExamKind,
  ExamListQuery,
  ExamRepository,
  ExamRequestPayload,
  ExamResultPayload,
  ExamStatus,
  ExamSummary,
} from "@/core/clinical/exam";
import type { ExamType, ExamTypeCategory, ExamTypeInput, ExamTypeListQuery, ExamTypeRepository, ExamTypeStatus } from "@/core/clinical/exam-type";
import { ok, type Result } from "@/core/shared/result";
import { toPage, type PagedResultDto } from "./dtos";
import type { PrevitaHttpClient } from "./http-client";

// Contratos de /api/v1/clinical/** (Previta.Application/Clinical da API).

export interface ExamTypeDto {
  readonly id: string;
  readonly name: string;
  readonly category: ExamTypeCategory;
  readonly status: ExamTypeStatus;
  readonly createdAt: string;
  readonly version: number;
}

export interface ExamItemDto {
  readonly id: string;
  readonly examTypeId: string;
  readonly name: string;
  readonly hasResult: boolean;
  readonly outcome: ExamItemOutcome | null;
  readonly result: string | null;
  readonly performedAt: string | null;
}

export interface ExamDto {
  readonly id: string;
  readonly workerId: string;
  readonly workerName: string;
  readonly workerDocumentNumber: string | null;
  readonly workerJobTitle: string | null;
  readonly companyId: string;
  readonly companyName: string;
  readonly kind: ExamKind;
  readonly status: ExamStatus;
  readonly scheduledFor: string | null;
  readonly requestedByName: string | null;
  readonly items: readonly ExamItemDto[];
  readonly clinicalAccess: boolean;
  readonly clinicalNotes: string | null;
  readonly aptitude: Aptitude | null;
  readonly restrictions: string | null;
  readonly recommendations: string | null;
  readonly validUntil: string | null;
  readonly examinedByName: string | null;
  readonly completedAt: string | null;
  readonly cancellationReason: string | null;
  readonly createdAt: string;
  readonly version: number;
  readonly document?: ExamDocumentDto | null;
  /** Ausente em versões antigas da API: conta como actual. */
  readonly expired?: boolean;
}

export interface ExamDocumentDto {
  readonly fileName: string;
  readonly contentType: string;
  readonly sizeBytes: number;
  readonly uploadedByName: string | null;
  readonly uploadedAt: string;
  readonly downloadUrl: string;
}

export const toExamDocument = (dto: ExamDocumentDto): ExamDocument => ({
  fileName: dto.fileName,
  contentType: dto.contentType,
  sizeBytes: dto.sizeBytes,
  uploadedByName: dto.uploadedByName,
  uploadedAt: new Date(dto.uploadedAt),
});

export interface ExamSummaryDto {
  readonly id: string;
  readonly workerId: string;
  readonly workerName: string;
  readonly companyId: string;
  readonly companyName: string;
  readonly kind: ExamKind;
  readonly status: ExamStatus;
  readonly scheduledFor: string | null;
  readonly aptitude: Aptitude | null;
  readonly validUntil: string | null;
  readonly completedAt: string | null;
  readonly createdAt: string;
  readonly itemCount: number;
  readonly pendingItemCount: number;
  readonly expired?: boolean;
}

const date = (value: string | null): Date | null => (value ? new Date(value) : null);

export const toExamType = (dto: ExamTypeDto): ExamType => ({ ...dto, createdAt: new Date(dto.createdAt) });

const toExamItem = (dto: ExamItemDto): ExamItem => ({ ...dto, performedAt: date(dto.performedAt) });

export const toExam = (dto: ExamDto): Exam => ({
  ...dto,
  items: dto.items.map(toExamItem),
  scheduledFor: date(dto.scheduledFor),
  completedAt: date(dto.completedAt),
  createdAt: new Date(dto.createdAt),
  document: dto.document ? toExamDocument(dto.document) : null,
  expired: dto.expired ?? false,
});

export const toExamSummary = (dto: ExamSummaryDto): ExamSummary => ({
  ...dto,
  scheduledFor: date(dto.scheduledFor),
  completedAt: date(dto.completedAt),
  createdAt: new Date(dto.createdAt),
  expired: dto.expired ?? false,
});

function map<TIn, TOut>(result: Result<TIn>, mapper: (value: TIn) => TOut): Result<TOut> {
  return result.ok ? ok(mapper(result.value)) : result;
}

const id = encodeURIComponent;

/** Adaptador da porta ExamTypeRepository: /api/v1/clinical/exam-types. */
export class ApiExamTypeRepository implements ExamTypeRepository {
  constructor(private readonly http: PrevitaHttpClient) {}

  async list(query: ExamTypeListQuery) {
    const { page, pageSize, sort, q, status, category } = query;
    return map(await this.http.get<PagedResultDto<ExamTypeDto>>("/clinical/exam-types", { page, pageSize, sort, q, status, category }), (dto) =>
      toPage(dto, toExamType),
    );
  }

  async create(input: ExamTypeInput) {
    return map(await this.http.post<ExamTypeDto>("/clinical/exam-types", input), toExamType);
  }

  async update(typeId: string, input: ExamTypeInput, expectedVersion?: number) {
    return map(await this.http.patch<ExamTypeDto>(`/clinical/exam-types/${id(typeId)}`, input, { ifMatch: expectedVersion }), toExamType);
  }

  async deactivate(typeId: string, expectedVersion?: number) {
    return map(await this.http.post<ExamTypeDto>(`/clinical/exam-types/${id(typeId)}/deactivate`, undefined, { ifMatch: expectedVersion }), toExamType);
  }

  async activate(typeId: string, expectedVersion?: number) {
    return map(await this.http.post<ExamTypeDto>(`/clinical/exam-types/${id(typeId)}/activate`, undefined, { ifMatch: expectedVersion }), toExamType);
  }

  async loadDefaults() {
    return map(await this.http.post<{ added: number }>("/clinical/exam-types/defaults"), (dto) => dto.added);
  }
}

/** Adaptador da porta ExamRepository: /api/v1/clinical/exams. */
export class ApiExamRepository implements ExamRepository {
  constructor(private readonly http: PrevitaHttpClient) {}

  async list(query: ExamListQuery) {
    const { page, pageSize, sort, q, status, kind, aptitude, companyId, workerId, expiringBefore, validity } = query;
    const result = await this.http.get<PagedResultDto<ExamSummaryDto>>("/clinical/exams", {
      page,
      pageSize,
      sort,
      q,
      status,
      kind,
      aptitude,
      companyId,
      workerId,
      expiringBefore,
      validity,
    });
    return map(result, (dto) => toPage(dto, toExamSummary));
  }

  async get(examId: string) {
    return map(await this.http.get<ExamDto>(`/clinical/exams/${id(examId)}`), toExam);
  }

  async request(input: ExamRequestPayload) {
    return map(await this.http.post<ExamDto>("/clinical/exams", input), toExam);
  }

  async schedule(examId: string, scheduledFor: string, expectedVersion?: number) {
    return map(await this.http.post<ExamDto>(`/clinical/exams/${id(examId)}/schedule`, { scheduledFor }, { ifMatch: expectedVersion }), toExam);
  }

  async addItem(examId: string, examTypeId: string, expectedVersion?: number) {
    return map(await this.http.post<ExamDto>(`/clinical/exams/${id(examId)}/items`, { examTypeId }, { ifMatch: expectedVersion }), toExam);
  }

  async removeItem(examId: string, itemId: string, expectedVersion?: number) {
    return map(await this.http.delete<ExamDto>(`/clinical/exams/${id(examId)}/items/${id(itemId)}`, { ifMatch: expectedVersion }), toExam);
  }

  async recordResult(examId: string, itemId: string, input: ExamResultPayload, expectedVersion?: number) {
    const path = `/clinical/exams/${id(examId)}/items/${id(itemId)}/result`;
    return map(await this.http.put<ExamDto>(path, input, { ifMatch: expectedVersion }), toExam);
  }

  async complete(examId: string, input: ExamCompletionPayload, expectedVersion?: number) {
    return map(await this.http.post<ExamDto>(`/clinical/exams/${id(examId)}/complete`, input, { ifMatch: expectedVersion }), toExam);
  }

  async cancel(examId: string, reason: string, expectedVersion?: number) {
    return map(await this.http.post<ExamDto>(`/clinical/exams/${id(examId)}/cancel`, { reason }, { ifMatch: expectedVersion }), toExam);
  }

  async uploadDocument(examId: string, file: File) {
    const form = new FormData();
    form.set("file", file, file.name);
    return map(await this.http.putMultipart<ExamDocumentDto>(`/clinical/exams/${id(examId)}/document`, form), toExamDocument);
  }

  async getDocument(examId: string) {
    return await this.http.getFile(`/clinical/exams/${id(examId)}/document`);
  }
}
