import { container } from "@/composition/container";
import { can } from "@/core/identity/domain";
import type { Worker, WorkerListQuery } from "@/core/organization/worker";
import { WorkerStatuses, WorkerSortFields } from "@/core/organization/worker";
import { Permissions } from "@/core/security/access";
import { filterFrom, MaxPageSize, pageQueryFrom } from "@/core/shared/paging";
import { requireUser, redirectOnAuthError } from "../../../_lib/session";

type SearchParams = Record<string, string | string[] | undefined>;

function firstParam(params: SearchParams, name: string) {
  const value = params[name];
  return typeof value === "string" ? value.trim().slice(0, 100) || undefined : undefined;
}

function validDate(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : undefined;
}

function csvCell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

function toCsv(workers: readonly Worker[]) {
  const formatDate = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Africa/Luanda",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  const header = ["Nome", "Nº do BI", "Nº colaborador", "Função", "Empresa", "Estado", "Admitido em"];
  const rows = workers.map((worker) => [
    worker.fullName,
    worker.documentNumber ?? "",
    worker.employeeNumber ?? "",
    worker.jobTitle ?? "",
    worker.companyName,
    worker.status === "Active" ? "Activo" : "Inactivo",
    formatDate.format(worker.createdAt),
  ]);
  return `\uFEFF${[header, ...rows].map((row) => row.map(csvCell).join(";")).join("\r\n")}\r\n`;
}

export async function GET(request: Request) {
  const user = await requireUser();
  if (!can(user, Permissions.WorkersRead)) return new Response(null, { status: 403 });

  const params = Object.fromEntries(new URL(request.url).searchParams.entries());
  const raw = params as SearchParams;
  const companyId = firstParam(raw, "companyId");
  if (companyId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(companyId)) {
    return new Response("O filtro de empresa é inválido.", { status: 400 });
  }
  const paging = pageQueryFrom(raw, WorkerSortFields);
  const query: WorkerListQuery = {
    ...paging,
    page: 1,
    pageSize: MaxPageSize,
    status: filterFrom(raw, "status", WorkerStatuses),
    companyId,
    fullName: firstParam(raw, "fullName"),
    documentNumber: firstParam(raw, "documentNumber"),
    employeeNumber: firstParam(raw, "employeeNumber"),
    jobTitle: firstParam(raw, "jobTitle"),
    createdDate: validDate(firstParam(raw, "createdDate")),
  };

  const workers: Worker[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const result = await container().listWorkers({ ...query, page });
    if (!result.ok) {
      redirectOnAuthError(result.error);
      return new Response(`Não foi possível exportar os colaboradores (${result.error.code}).`, {
        status: result.error.status ?? 502,
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" },
      });
    }
    workers.push(...result.value.items);
    totalPages = result.value.totalPages;
    page += 1;
  } while (page <= totalPages);

  const filename = `colaboradores-${new Date().toISOString().slice(0, 10)}.csv`;
  return new Response(toCsv(workers), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
