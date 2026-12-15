import { describe, expect, it } from "vitest";
import { makeSendReport, parseEmails, validateReportSend, type ReportRepository, type ReportSendInput, type ReportSendRequest } from "@/core/reports/report";
import { ok } from "@/core/shared/result";

const base: ReportSendInput = { report: "Exams", companyId: "", from: "", to: "", status: "", recipient: "Me", emails: "", message: "" };

describe("enviar relatório por email", () => {
  it("separa os emails por vírgula, ponto e vírgula ou espaço, sem repetidos", () => {
    expect(parseEmails(" a@x.ao, b@x.ao;A@X.ao  c@x.ao ")).toEqual(["a@x.ao", "b@x.ao", "c@x.ao"]);
    expect(parseEmails("")).toEqual([]);
  });

  it("aceita o meu email, o da empresa escolhida e emails indicados", () => {
    expect(validateReportSend(base)).toBeNull();
    expect(validateReportSend({ ...base, recipient: "Company", companyId: "c1" })).toBeNull();
    expect(validateReportSend({ ...base, recipient: "Custom", emails: "rh@empresa.ao, dir@empresa.ao" })).toBeNull();
  });

  it("recusa destinos incompletos ou inválidos", () => {
    expect(validateReportSend({ ...base, recipient: "Company" })?.companyId).toBeDefined();
    expect(validateReportSend({ ...base, recipient: "Custom" })?.emails).toBeDefined();
    expect(validateReportSend({ ...base, recipient: "Custom", emails: "rh@empresa" })?.emails).toBeDefined();
    expect(validateReportSend({ ...base, recipient: "Custom", emails: "a@x.ao b@x.ao c@x.ao d@x.ao e@x.ao f@x.ao" })?.emails).toBeDefined();
    expect(validateReportSend({ ...base, recipient: "Outro" })?.recipient).toBeDefined();
    expect(validateReportSend({ ...base, message: "x".repeat(1001) })?.message).toBeDefined();
    expect(validateReportSend({ ...base, from: "2026-12-31", to: "2026-01-01" })?.to).toBeDefined();
  });

  it("o mapa de aptidão ignora o período e o estado", async () => {
    let sent: ReportSendRequest | undefined;
    const reports = {
      send: async (request: ReportSendRequest) => {
        sent = request;
        return ok({ sentTo: ["rh@empresa.ao"], rows: 3 });
      },
    } as unknown as ReportRepository;

    const result = await makeSendReport({ reports })({
      ...base,
      report: "AptitudeMap",
      companyId: "c1",
      from: "2026-01-01",
      status: "Completed",
      recipient: "Custom",
      emails: "rh@empresa.ao; RH@empresa.ao",
      message: "  Segue o mapa.  ",
    });

    expect(result.ok).toBe(true);
    expect(sent).toEqual({
      report: "AptitudeMap",
      recipient: "Custom",
      companyId: "c1",
      from: undefined,
      to: undefined,
      status: undefined,
      emails: ["rh@empresa.ao"],
      message: "Segue o mapa.",
    });
  });
});
