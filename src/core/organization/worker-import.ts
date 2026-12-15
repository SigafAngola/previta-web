import type { Gender, WorkerDetails } from "./worker";

/**
 * Leitura de uma lista de colaboradores em CSV (Excel em português: separador ";"). Aceita cabeçalho com estas
 * colunas, por qualquer ordem: Nome; BI; Género; Data de nascimento; Morada; Função; Telefone; Email;
 * Nº colaborador. Sem cabeçalho, assume essa ordem. Género: M/F, Masculino/Feminino. Data: DD/MM/AAAA ou AAAA-MM-DD.
 */
export const WorkerImportColumns = ["Nome", "BI", "Género", "Data de nascimento", "Morada", "Função", "Telefone", "Email", "Nº colaborador"] as const;

export const WorkerImportMaxRows = 500;

type Field = keyof WorkerDetails;

const Aliases: Readonly<Record<Field, readonly string[]>> = {
  fullName: ["nome", "nome completo", "full name", "fullname", "name"],
  documentNumber: ["bi", "documento", "nº bi", "n bi", "numero do bi", "bi / passaporte", "document number"],
  gender: ["genero", "sexo", "gender"],
  birthDate: ["data de nascimento", "nascimento", "data nascimento", "birth date", "birthdate"],
  address: ["morada", "endereco", "address"],
  jobTitle: ["funcao", "cargo", "funcao / cargo", "job title"],
  phone: ["telefone", "telemovel", "contacto", "phone"],
  email: ["email", "e-mail"],
  employeeNumber: ["no colaborador", "n colaborador", "numero do colaborador", "numero de colaborador", "nº colaborador", "employee number"],
};

const Order: readonly Field[] = ["fullName", "documentNumber", "gender", "birthDate", "address", "jobTitle", "phone", "email", "employeeNumber"];

const plain = (value: string) => value.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/º/g, "o").trim();

/** M/F, Masculino/Feminino, Male/Female; outro valor fica como veio (a validação recusa-o). */
export function parseGender(value: string): Gender | string {
  const v = plain(value);
  if (["m", "masculino", "male", "homem"].includes(v)) return "Male";
  if (["f", "feminino", "female", "mulher"].includes(v)) return "Female";
  return value.trim();
}

/** DD/MM/AAAA, DD-MM-AAAA ou AAAA-MM-DD para AAAA-MM-DD; outro formato fica como veio. */
export function parseBirthDate(value: string): string {
  const v = value.trim();
  const pt = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(v);
  if (pt) return `${pt[3]}-${pt[2].padStart(2, "0")}-${pt[1].padStart(2, "0")}`;
  return v;
}

function rowsOf(source: string): string[][] {
  const clean = source.replace(/^﻿/, "").trim();
  if (!clean) return [];

  const firstLine = clean.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = firstLine.includes(";") ? ";" : firstLine.includes("\t") ? "\t" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < clean.length; i += 1) {
    const char = clean[i];
    if (char === '"') {
      if (quoted && clean[i + 1] === '"') {
        field += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === delimiter && !quoted) {
      row.push(field.trim());
      field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && clean[i + 1] === "\n") i += 1;
      row.push(field.trim());
      if (row.some((value) => value)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  row.push(field.trim());
  if (row.some((value) => value)) rows.push(row);
  return rows;
}

export function parseWorkerCsv(source: string): WorkerDetails[] {
  const rows = rowsOf(source);
  if (rows.length === 0) return [];

  const header = rows[0].map(plain);
  const columnOf = (field: Field) => header.findIndex((h) => Aliases[field].map(plain).includes(h));
  const hasHeader = Order.some((field) => columnOf(field) >= 0);
  const indexes = Object.fromEntries(Order.map((field, position) => [field, hasHeader ? columnOf(field) : position])) as Record<Field, number>;
  const data = hasHeader ? rows.slice(1) : rows;

  return data.slice(0, WorkerImportMaxRows + 1).map((values) => {
    const cell = (field: Field) => (indexes[field] >= 0 ? (values[indexes[field]] ?? "") : "");
    return {
      fullName: cell("fullName"),
      documentNumber: cell("documentNumber"),
      gender: parseGender(cell("gender")),
      birthDate: parseBirthDate(cell("birthDate")),
      address: cell("address"),
      jobTitle: cell("jobTitle"),
      phone: cell("phone"),
      email: cell("email"),
      employeeNumber: cell("employeeNumber"),
    };
  });
}
