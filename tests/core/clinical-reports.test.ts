import { describe, expect, it } from "vitest";
import { formatBytes, validateExamDocument } from "@/core/clinical/exam";
import { validateExamReport } from "@/core/reports/report";
import { expiryText } from "@/core/clinical/surveillance";
import { complianceLevel, needingExam } from "@/core/statistics/overview";

describe("comprovativo do exame", () => {
  it("aceita PDF, PNG e JPEG até 10 MB", () => {
    expect(validateExamDocument({ name: "ficha.pdf", type: "application/pdf", size: 1000 })).toBeNull();
    expect(validateExamDocument({ name: "foto.JPG", type: "", size: 1000 })).toBeNull();
  });

  it("recusa ficheiro vazio, grande demais ou de outro tipo", () => {
    expect(validateExamDocument(null)?.file).toBeDefined();
    expect(validateExamDocument({ name: "ficha.pdf", type: "application/pdf", size: 11 * 1024 * 1024 })?.file).toBeDefined();
    expect(validateExamDocument({ name: "ficha.docx", type: "application/msword", size: 10 })?.file).toBeDefined();
  });

  it("mostra o tamanho legível", () => {
    expect(formatBytes(1536 * 1024)).toBe("1,5 MB");
    expect(formatBytes(200)).toBe("1 KB");
  });
});

describe("relatório de exames", () => {
  it("valida o período e o estado", () => {
    expect(validateExamReport({ companyId: "", from: "", to: "", status: "" })).toBeNull();
    expect(validateExamReport({ companyId: "", from: "2026-01-01", to: "2026-12-31", status: "Completed" })).toBeNull();
    expect(validateExamReport({ companyId: "", from: "2026-12-31", to: "2026-01-01", status: "" })?.to).toBeDefined();
    expect(validateExamReport({ companyId: "", from: "", to: "", status: "Outro" })?.status).toBeDefined();
  });
});

describe("vigilância", () => {
  it("conta em falta os vencidos e os sem exame", () => {
    expect(needingExam({ expired: 1, neverExamined: 2 })).toBe(3);
  });

  it("classifica a conformidade", () => {
    expect(complianceLevel(95)).toBe("good");
    expect(complianceLevel(75)).toBe("warning");
    expect(complianceLevel(40)).toBe("danger");
  });

  it("escreve o prazo", () => {
    expect(expiryText(12)).toBe("Vence em 12 dias");
    expect(expiryText(1)).toBe("Vence amanhã");
    expect(expiryText(0)).toBe("Vence hoje");
    expect(expiryText(-3)).toBe("Vencido há 3 dias");
    expect(expiryText(null)).toBe("Sem validade");
  });
});
