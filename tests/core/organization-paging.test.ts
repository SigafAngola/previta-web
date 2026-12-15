import { describe, expect, it, vi } from "vitest";
import {
  CompanySortFields,
  freeWorkerSlots,
  makeCreateCompany,
  makeSetWorkerLimit,
  parseWorkerLimit,
  validateNewCompany,
  type CompanyRepository,
  type NewCompany,
} from "@/core/organization/company";
import { makeCreateWorker, validateNewWorker, type WorkerRepository } from "@/core/organization/worker";
import { filterFrom, pageQueryFrom } from "@/core/shared/paging";
import { ok } from "@/core/shared/result";
import { makeFindErrorReport, normalizeReference, type ErrorReportRepository } from "@/core/support/error-report";

function fakeCompanies(): CompanyRepository {
  return {
    list: vi.fn(),
    get: vi.fn(),
    create: vi.fn(async (c) =>
      ok({ id: "1", ...c, hasLogo: true, employeeLimit: 50, status: "Active" as const, maxWorkers: null, activeWorkers: 0, createdAt: new Date(), version: 1 }),
    ),
    rename: vi.fn(),
    deactivate: vi.fn(),
    activate: vi.fn(),
    setWorkerLimit: vi.fn(),
    getLogo: vi.fn(),
    getSubscription: vi.fn(),
  };
}

describe("empresa", () => {
  const logo = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: "image/png" });
  const company = (overrides: Partial<NewCompany> = {}): NewCompany => ({
    name: "X",
    taxNumber: "123456",
    email: "rh@empresa.ao",
    phone: "+244 923 000 000",
    address: "",
    contactName: "",
    employeeLimit: "50",
    logo,
    ...overrides,
  });

  it("aceita NIF em minúsculas e com espaços à volta, e envia-o normalizado", async () => {
    const companies = fakeCompanies();
    await makeCreateCompany({ companies })(company({ name: "  Sonangol Saúde ", taxNumber: " 5417abc12 ", email: " rh@sonangol.ao " }));
    expect(companies.create).toHaveBeenCalledWith(expect.objectContaining({ name: "Sonangol Saúde", taxNumber: "5417ABC12", email: "rh@sonangol.ao" }));
  });

  it("recusa NIF curto ou com símbolos, como a API", () => {
    expect(validateNewCompany(company({ taxNumber: "12-34" }))).toHaveProperty("taxNumber");
    expect(validateNewCompany(company({ name: "" }))).toHaveProperty("name");
    expect(validateNewCompany(company())).toBeNull();
  });

  it("exige email, telefone, colaboradores contratados e logótipo", () => {
    expect(validateNewCompany(company({ email: "sem-arroba" }))).toHaveProperty("email");
    expect(validateNewCompany(company({ phone: " " }))).toHaveProperty("phone");
    expect(validateNewCompany(company({ employeeLimit: "0" }))).toHaveProperty("employeeLimit");
    expect(validateNewCompany(company({ logo: null }))).toHaveProperty("logo");
    expect(validateNewCompany(company({ logo: new Blob([new Uint8Array(1024 * 1024 + 1)], { type: "image/png" }) }))).toHaveProperty("logo");
  });
});

describe("limite de trabalhadores", () => {
  it.each([
    ["", 0, null],
    [" 25 ", 3, 25],
    ["3", 3, 3],
  ])("aceita %j com %i activos", (raw, active, expected) => {
    const result = parseWorkerLimit(raw, active);
    expect(result.ok ? result.value : "erro").toBe(expected);
  });

  it.each([
    ["-1", 0],
    ["2.5", 0],
    ["dez", 0],
    ["1000001", 0],
    ["2", 3],
  ])("recusa %j com %i activos", (raw, active) => {
    const result = parseWorkerLimit(raw, active);
    expect(result.ok ? null : result.error.fieldErrors).toHaveProperty("maxWorkers");
  });

  it("não chama a API com um limite abaixo dos activos", async () => {
    const companies = fakeCompanies();
    await makeSetWorkerLimit({ companies })("c1", "1", 5, 2);
    expect(companies.setWorkerLimit).not.toHaveBeenCalled();
    await makeSetWorkerLimit({ companies })("c1", "", 5, 2);
    expect(companies.setWorkerLimit).toHaveBeenCalledWith("c1", null, 2);
  });

  it("calcula as vagas livres", () => {
    expect(freeWorkerSlots({ maxWorkers: null, activeWorkers: 7 })).toBeNull();
    expect(freeWorkerSlots({ maxWorkers: 10, activeWorkers: 7 })).toBe(3);
    expect(freeWorkerSlots({ maxWorkers: 5, activeWorkers: 7 })).toBe(0);
  });
});

describe("trabalhador", () => {
  const blank = { fullName: "", documentNumber: "", jobTitle: "", gender: "", birthDate: "", address: "", phone: "", email: "", employeeNumber: "" };

  it("exige empresa e os dados pessoais obrigatórios", () => {
    expect(Object.keys(validateNewWorker({ ...blank, companyId: "", fullName: " " }) ?? {})).toEqual(["fullName", "documentNumber", "gender", "birthDate", "address", "companyId"]);
  });

  it("envia documento em maiúsculas e campos opcionais vazios como null", async () => {
    const workers = { create: vi.fn(async () => ok({} as never)) } as unknown as WorkerRepository;
    await makeCreateWorker({ workers })({
      ...blank,
      companyId: "c1",
      fullName: " Ana ",
      documentNumber: " bi-1 ",
      jobTitle: "  ",
      gender: "Female",
      birthDate: "1990-05-17",
      address: " Rua 1 ",
    });
    expect(workers.create).toHaveBeenCalledWith("c1", {
      fullName: "Ana",
      documentNumber: "BI-1",
      jobTitle: null,
      gender: "Female",
      birthDate: "1990-05-17",
      address: "Rua 1",
      phone: null,
      email: null,
      employeeNumber: null,
    });
  });
});

describe("referência de erro", () => {
  it("aceita a linha copiada da mensagem de erro", () => {
    expect(normalizeReference(" Referência: C29AA4BC61F554105E9EABB724ADE0A5 ")).toBe("c29aa4bc61f554105e9eabb724ade0a5");
  });

  it("não chama a API com uma referência impossível", async () => {
    const reports: ErrorReportRepository = { list: vi.fn(), find: vi.fn() };
    const result = await makeFindErrorReport({ reports })("abc/../x");
    expect(result.ok).toBe(false);
    expect(reports.find).not.toHaveBeenCalled();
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
