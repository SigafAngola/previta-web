import { describe, expect, it, vi } from "vitest";
import { PrevitaHttpClient } from "@/adapters/previta-api/http-client";
import { ApiCompanyRepository } from "@/adapters/previta-api/repositories";

function client(response: Response | Error, credentials = true) {
  const fetchMock = vi.fn<(url: string | URL | Request, init?: RequestInit) => Promise<Response>>(async () => {
    if (response instanceof Error) {
      throw response;
    }
    return response;
  });
  const http = new PrevitaHttpClient({
    baseUrl: "http://api.test/",
    timeoutMs: 5000,
    fetch: fetchMock as unknown as typeof fetch,
    credentials: credentials ? { accessToken: async () => "jwt", tenantId: async () => "tenant-1" } : undefined,
  });
  return { http, fetchMock };
}

const json = (body: unknown, status = 200, type = "application/json") =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": type } });

describe("PrevitaHttpClient", () => {
  it("envia token, tenant, correlação e parâmetros sem valores vazios", async () => {
    const { http, fetchMock } = client(json({ items: [], page: 1, pageSize: 20, totalCount: 0, totalPages: 0, hasNextPage: false }));
    await new ApiCompanyRepository(http).list({ page: 2, pageSize: 20, q: "", sort: "-name" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe("http://api.test/api/v1/companies?page=2&pageSize=20&sort=-name");
    const headers = new Headers(init?.headers);
    expect(headers.get("Authorization")).toBe("Bearer jwt");
    expect(headers.get("X-Tenant-Id")).toBe("tenant-1");
    expect(headers.get("X-Correlation-Id")).toMatch(/^[0-9a-f-]{36}$/);
    expect(init?.cache).toBe("no-store");
  });

  it("traduz ProblemDetails em AppError pelo code", async () => {
    const problem = { title: "NIF já registado", status: 409, code: "ORG.COMPANY.TAX_NUMBER_TAKEN", traceId: "00-abc" };
    const { http } = client(json(problem, 409, "application/problem+json"));
    const result = await http.post("/companies", { name: "X", taxNumber: "12345" });
    expect(result).toEqual({
      ok: false,
      error: { code: "ORG.COMPANY.TAX_NUMBER_TAKEN", message: "NIF já registado", status: 409, traceId: "00-abc", fieldErrors: undefined },
    });
  });

  it("mantém os erros por campo da validação", async () => {
    const problem = { title: "Inválido", status: 400, code: "VALIDATION.FAILED", errors: { Email: ["Email inválido."] } };
    const { http } = client(json(problem, 400, "application/problem+json"));
    const result = await http.post("/members", {});
    expect(result.ok ? null : result.error.fieldErrors).toEqual({ Email: ["Email inválido."] });
  });

  it("devolve CLIENT.NETWORK quando a API não responde", async () => {
    const { http } = client(new TypeError("fetch failed"));
    const result = await http.get("/auth/me");
    expect(result.ok ? null : result.error.code).toBe("CLIENT.NETWORK");
  });

  it("devolve CLIENT.TIMEOUT quando a API demora demais", async () => {
    const timeout = new Error("timeout");
    timeout.name = "TimeoutError";
    const { http } = client(timeout);
    const result = await http.get("/auth/me");
    expect(result.ok ? null : result.error.code).toBe("CLIENT.TIMEOUT");
  });

  it("não envia credenciais em pedidos anónimos (login)", async () => {
    const { http, fetchMock } = client(json({}));
    await http.post("/auth/login", { email: "a", password: "b" }, { anonymous: true });
    expect(new Headers(fetchMock.mock.calls[0][1]?.headers).has("Authorization")).toBe(false);
  });

  it("aceita 204 sem corpo", async () => {
    const { http } = client(new Response(null, { status: 204 }));
    expect(await http.post("/auth/logout")).toEqual({ ok: true, value: undefined });
  });
});
