import { describe, expect, it, vi } from "vitest";
import { CompanySortFields, makeCreateCompany, validateNewCompany, type CompanyRepository } from "@/core/organization/company";
import { validateNewTenant } from "@/core/platform/tenant";
import { filterFrom, pageQueryFrom } from "@/core/shared/paging";
import { ok } from "@/core/shared/result";

describe("empresa", () => {
  it("aceita NIF em minúsculas e com espaços à volta, e envia-o normalizado", async () => {
    const companies: CompanyRepository = {
      list: vi.fn(),
      get: vi.fn(),
      create: vi.fn(async (c) => ok({ id: "1", ...c, status: "Active" as const, createdAt: new Date(), version: 1 })),
    };
    await makeCreateCompany({ companies })({ name: "  Sonangol Saúde ", taxNumber: " 5417abc12 " });
    expect(companies.create).toHaveBeenCalledWith({ name: "Sonangol Saúde", taxNumber: "5417ABC12" });
  });

  it("recusa NIF curto ou com símbolos, como a API", () => {
    expect(validateNewCompany({ name: "X", taxNumber: "12-34" })).toHaveProperty("taxNumber");
    expect(validateNewCompany({ name: "", taxNumber: "123456" })).toHaveProperty("name");
    expect(validateNewCompany({ name: "X", taxNumber: "123456" })).toBeNull();
  });
});

describe("tenant", () => {
  it.each(["ab", "-abc", "abc-", "a_b", "clínica"])("recusa o código %s", (code) => {
    expect(validateNewTenant({ name: "Clínica", code })).toHaveProperty("code");
  });

  it("aceita minúsculas, dígitos e hífen, e passa maiúsculas para minúsculas como a API", () => {
    expect(validateNewTenant({ name: "Clínica", code: "clinica-luanda-2" })).toBeNull();
    expect(validateNewTenant({ name: "Clínica", code: " Clinica-Luanda " })).toBeNull();
  });
});

describe("parâmetros de listagem", () => {
  it("usa os valores por omissão da API e ignora o que provocaria 400", () => {
    expect(pageQueryFrom({ page: "0", pageSize: "500", sort: "-password", q: "  " }, CompanySortFields)).toEqual({
      page: 1,
      pageSize: 100,
      sort: undefined,
      q: undefined,
    });
  });

  it("mantém ordenação descendente da allow-list e corta a pesquisa a 100 caracteres", () => {
    const query = pageQueryFrom({ page: "3", sort: "-createdAt", q: "x".repeat(150) }, CompanySortFields);
    expect(query.page).toBe(3);
    expect(query.sort).toBe("-createdAt");
    expect(query.q).toHaveLength(100);
  });

  it("só aceita filtros conhecidos", () => {
    expect(filterFrom({ status: "Active" }, "status", ["Active", "Inactive"])).toBe("Active");
    expect(filterFrom({ status: "DROP" }, "status", ["Active", "Inactive"])).toBeUndefined();
  });
});
