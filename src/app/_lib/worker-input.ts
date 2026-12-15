import type { WorkerDetails } from "@/core/organization/worker";
import { text } from "./form-data";

/** Dados pessoais do formulário de admissão ou edição de um trabalhador. */
export function workerDetailsFrom(form: FormData): WorkerDetails {
  return {
    fullName: text(form, "fullName"),
    documentNumber: text(form, "documentNumber"),
    jobTitle: text(form, "jobTitle"),
    gender: text(form, "gender"),
    birthDate: text(form, "birthDate"),
    address: text(form, "address"),
    phone: text(form, "phone"),
    email: text(form, "email"),
    employeeNumber: text(form, "employeeNumber"),
  };
}
