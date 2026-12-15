import { describe, expect, it, vi } from "vitest";
import { ApiExamRepository } from "@/adapters/previta-api/clinical";
import { expiredReason } from "@/core/clinical/exam";
import { PrevitaHttpClient } from "@/adapters/previta-api/http-client";

const row = {
  id: "exam-1",
  workerId: "worker-1",
  workerName: "Ana",
  companyId: "company-1",
  companyName: "Empresa",
  kind: "Periodic",
  status: "Completed",
  scheduledFor: null,
  aptitude: "Fit",
  validUntil: "2026-01-31",
  completedAt: "2025-02-01T10:00:00Z",
  createdAt: "2025-01-20T10:00:00Z",
  itemCount: 1,
  pendingItemCount: 0,
};

function repository(items: readonly object[]) {
  const body = { items, page: 1, pageSize: 20, totalCount: items.length, totalPages: 1, hasNextPage: false };
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status: 200, headers: { "Content-Type": "application/json" } }));
  const http = new PrevitaHttpClient({ baseUrl: "http://api.test/", timeoutMs: 5000, fetch: fetchMock as unknown as typeof fetch });
  return { exams: new ApiExamRepository(http), fetchMock };
}

describe("Histórico de exames fora da validade", () => {
  it("pede à API só o histórico e marca os exames como inactivos", async () => {
    const { exams, fetchMock } = repository([{ ...row, expired: true }]);

    const result = await exams.list({ page: 1, pageSize: 20, validity: "Expired" });

    expect(String((fetchMock.mock.calls[0] as unknown[])[0])).toBe("http://api.test/api/v1/clinical/exams?page=1&pageSize=20&validity=Expired");
    expect(result.ok && result.value.items[0].expired).toBe(true);
  });

  it("sem o campo na resposta, o exame conta como actual", async () => {
    const { exams } = repository([row]);

    const result = await exams.list({ page: 1, pageSize: 20, validity: "Current" });

    expect(result.ok && result.value.items[0].expired).toBe(false);
  });
});

describe("expiredReason", () => {
  it("distingue a aptidão vencida da data marcada que passou", () => {
    expect(expiredReason({ expired: true, status: "Completed" })).toBe("Aptidão vencida");
    expect(expiredReason({ expired: true, status: "Scheduled" })).toBe("Data marcada passou");
    expect(expiredReason({ expired: false, status: "Scheduled" })).toBeNull();
  });
});
