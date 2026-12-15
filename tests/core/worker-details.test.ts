import { describe, expect, it } from "vitest";
import { describeBirthDate, normalizeWorkerDetails, validateWorkerDetails, type WorkerDetails } from "@/core/organization/worker";
import { parseBirthDate, parseGender, parseWorkerCsv, WorkerImportMaxRows } from "@/core/organization/worker-import";

const today = "2026-12-14";

const valid: WorkerDetails = {
  fullName: "Ana Domingos",
  documentNumber: "004512345la042",
  gender: "Female",
  birthDate: "1990-05-17",
  address: "Rua da Missão, 12, Luanda",
  jobTitle: "",
  phone: "",
  email: "",
  employeeNumber: "",
};

describe("dados pessoais do colaborador", () => {
  it("aceita só os obrigatórios: nome, BI, género, data de nascimento e morada", () => {
    expect(validateWorkerDetails(valid, today)).toBeNull();
  });

  it("recusa a falta de cada campo obrigatório", () => {
    const errors = validateWorkerDetails({ ...valid, fullName: " ", documentNumber: "", gender: "", birthDate: "", address: "" }, today);
    expect(Object.keys(errors ?? {}).sort()).toEqual(["address", "birthDate", "documentNumber", "fullName", "gender"]);
  });

  it("exige entre 14 e 100 anos", () => {
    expect(validateWorkerDetails({ ...valid, birthDate: "2012-12-14" }, today)).toBeNull();
    expect(validateWorkerDetails({ ...valid, birthDate: "2012-12-15" }, today)?.birthDate).toBeDefined();
    expect(validateWorkerDetails({ ...valid, birthDate: "1926-12-14" }, today)).toBeNull();
    expect(validateWorkerDetails({ ...valid, birthDate: "1925-12-13" }, today)?.birthDate).toBeDefined();
    expect(validateWorkerDetails({ ...valid, birthDate: "2030-01-01" }, today)?.birthDate).toBeDefined();
  });

  it("valida telefone e email quando indicados", () => {
    const errors = validateWorkerDetails({ ...valid, phone: "923 abc", email: "ana@" }, today);
    expect(Object.keys(errors ?? {}).sort()).toEqual(["email", "phone"]);
    expect(validateWorkerDetails({ ...valid, phone: "+244 923 456 789", email: "ana@empresa.ao" }, today)).toBeNull();
  });

  it("normaliza como a API: BI e nº de colaborador em maiúsculas, email em minúsculas, opcionais vazios a null", () => {
    expect(normalizeWorkerDetails({ ...valid, email: " Ana@Empresa.AO ", employeeNumber: "ab-0001" })).toMatchObject({
      documentNumber: "004512345LA042",
      email: "ana@empresa.ao",
      employeeNumber: "AB-0001",
      jobTitle: null,
      phone: null,
    });
  });

  it("mostra a data de nascimento com a idade", () => {
    expect(describeBirthDate("1990-05-17", today)).toBe("17/05/1990 (36 anos)");
  });
});

describe("importação de colaboradores por CSV", () => {
  it("lê género e data em formato português", () => {
    expect(parseGender("F")).toBe("Female");
    expect(parseGender("masculino")).toBe("Male");
    expect(parseGender("x")).toBe("x");
    expect(parseBirthDate("7/3/1985")).toBe("1985-03-07");
    expect(parseBirthDate("1985-03-07")).toBe("1985-03-07");
  });

  it("aceita cabeçalho em qualquer ordem, com acentos e BOM", () => {
    const csv = "﻿Morada;Nome;Género;Data de nascimento;BI;Telefone;Nº colaborador\nRua 1, Luanda;Ana Domingos;F;17/05/1990;004512345LA042;+244 923 000 000;AB-0001\n";
    expect(parseWorkerCsv(csv)).toEqual([
      {
        fullName: "Ana Domingos",
        documentNumber: "004512345LA042",
        gender: "Female",
        birthDate: "1990-05-17",
        address: "Rua 1, Luanda",
        jobTitle: "",
        phone: "+244 923 000 000",
        email: "",
        employeeNumber: "AB-0001",
      },
    ]);
  });

  it("detecta quando o ficheiro ultrapassa o limite, sem truncar silenciosamente", () => {
    const rows = Array.from({ length: WorkerImportMaxRows + 1 }, (_, index) =>
      `Colaborador ${index};BI-${index};M;01/01/1990;Luanda`);
    const csv = ["Nome;BI;Género;Data de nascimento;Morada", ...rows].join("\n");
    expect(parseWorkerCsv(csv)).toHaveLength(WorkerImportMaxRows + 1);
  });

  it("sem cabeçalho assume a ordem do modelo e respeita aspas", () => {
    const csv = 'João Kiala;000123456LA011;M;01/02/1980;"Bairro Azul; casa 4";Motorista;923000000;joao@x.ao;AB-0002';
    const [row] = parseWorkerCsv(csv);
    expect(row).toMatchObject({ fullName: "João Kiala", gender: "Male", birthDate: "1980-02-01", address: "Bairro Azul; casa 4", jobTitle: "Motorista", email: "joao@x.ao" });
  });
});
