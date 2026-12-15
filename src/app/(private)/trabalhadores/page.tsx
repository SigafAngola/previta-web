import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { can } from "@/core/identity/domain";
import { WorkerSortFields, WorkerStatuses } from "@/core/organization/worker";
import { Permissions } from "@/core/security/access";
import { filterFrom, MaxPageSize, pageQueryFrom } from "@/core/shared/paging";
import { ArrowRightIcon, BuildingIcon, DownloadIcon, PlusIcon, UploadIcon, UsersIcon } from "@/ui/icons";
import { DateTime, EmptyState, ErrorState, FilterBar, PageHeader, Pagination, StatusBadge } from "@/ui/listing";
import { Notice } from "@/ui/notice";
import { checked, requireUser } from "../../_lib/session";

export const metadata: Metadata = { title: "Trabalhadores" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

const basePath = "/trabalhadores";

function textFilter(raw: Record<string, string | string[] | undefined>, name: string) {
  const value = raw[name];
  return typeof value === "string" ? value.trim().slice(0, 100) || undefined : undefined;
}

function dateFilter(raw: Record<string, string | string[] | undefined>) {
  const value = raw.createdDate;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : undefined;
}

function hrefFor(path: string, params: Readonly<Record<string, string | undefined>>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) search.set(key, value);
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

export default async function WorkersPage({ searchParams }: Props) {
  const [user, raw] = await Promise.all([requireUser(), searchParams]);
  if (!can(user, Permissions.WorkersRead)) {
    redirect("/");
  }

  const app = container();
  // A API já limita as empresas ao âmbito de quem pede: a lista serve de filtro e de allow-list do companyId.
  const companies = checked(await app.listCompanies({ page: 1, pageSize: MaxPageSize, sort: "name" }));
  const companyOptions = companies.ok ? companies.value.items.map((c) => ({ value: c.id, label: c.name })) : [];
  const query = {
    ...pageQueryFrom(raw, WorkerSortFields),
    status: filterFrom(raw, "status", WorkerStatuses),
    companyId: filterFrom(raw, "companyId", companyOptions.map((c) => c.value)),
    fullName: textFilter(raw, "fullName"),
    documentNumber: textFilter(raw, "documentNumber"),
    employeeNumber: textFilter(raw, "employeeNumber"),
    jobTitle: textFilter(raw, "jobTitle"),
    createdDate: dateFilter(raw),
  };
  const params = {
    q: query.q,
    status: query.status,
    companyId: query.companyId,
    fullName: query.fullName,
    documentNumber: query.documentNumber,
    employeeNumber: query.employeeNumber,
    jobTitle: query.jobTitle,
    createdDate: query.createdDate,
    sort: query.sort,
    page: query.page > 1 ? String(query.page) : undefined,
    pageSize: String(query.pageSize),
  };
  const [result, totalResult, activeResult, inactiveResult] = await Promise.all([
    app.listWorkers(query),
    app.listWorkers({ page: 1, pageSize: 1 }),
    app.listWorkers({ page: 1, pageSize: 1, status: "Active" }),
    app.listWorkers({ page: 1, pageSize: 1, status: "Inactive" }),
  ]);
  const checkedResult = checked(result);
  const totalChecked = checked(totalResult);
  const activeChecked = checked(activeResult);
  const inactiveChecked = checked(inactiveResult);
  const total = totalChecked.ok ? totalChecked.value.totalCount : 0;
  const active = activeChecked.ok ? activeChecked.value.totalCount : 0;
  const inactive = inactiveChecked.ok ? inactiveChecked.value.totalCount : 0;
  const companyCount = companies.ok ? companies.value.totalCount : 0;
  const canManage = can(user, Permissions.WorkersManage);
  const filtered = Boolean(query.q || query.status || query.companyId || query.fullName || query.documentNumber || query.employeeNumber || query.jobTitle || query.createdDate);
  const exportParams = { ...params, page: undefined, pageSize: undefined };
  const sortHref = (field: string) =>
    hrefFor(basePath, { ...params, sort: query.sort === field ? `-${field}` : field, page: undefined });
  const sortState = (field: string) =>
    query.sort === field ? "ascending" : query.sort === `-${field}` ? "descending" : "none";

  return (
    <>
      <PageHeader title="Colaboradores" description="Gerencie os colaboradores das empresas da organização." />
      <Notice
        query={raw}
        messages={{
          admitido: "Colaborador admitido.",
          importados: "Colaboradores importados.",
          falhas: "Alguns colaboradores não puderam ser importados.",
        }}
      />

      <section className="worker-summary" aria-label="Resumo de colaboradores">
        <div className="worker-stat worker-stat-blue">
          <span className="worker-stat-icon"><UsersIcon /></span>
          <div><strong>{total.toLocaleString("pt-PT")}</strong><span>Total</span></div>
        </div>
        <div className="worker-stat worker-stat-green">
          <span className="worker-stat-icon"><UsersIcon /></span>
          <div><strong>{active.toLocaleString("pt-PT")}</strong><span>Activos</span></div>
        </div>
        <Link href={`${basePath}?status=Inactive`} className="worker-stat worker-stat-red">
          <span className="worker-stat-icon"><UsersIcon /></span>
          <div><strong>{inactive.toLocaleString("pt-PT")}</strong><span>Inactivos</span></div>
        </Link>
        <div className="worker-stat worker-stat-purple">
          <span className="worker-stat-icon"><BuildingIcon /></span>
          <div><strong>{companyCount.toLocaleString("pt-PT")}</strong><span>Empresas</span></div>
        </div>
      </section>

      <section className="panel">
        <FilterBar
          basePath={basePath}
          q={query.q}
          searchLabel="Pesquisar nome, documento ou função"
          actions={
            <>
              <Link href={hrefFor(`${basePath}/exportar`, exportParams)} className="button">
                <DownloadIcon />
                Exportar tudo
              </Link>
              {canManage && (
                <>
                <Link href={query.companyId ? `/trabalhadores/novo?companyId=${query.companyId}` : "/trabalhadores/novo"} className="button button-primary">
                  <PlusIcon />
                  Cadastro individual
                </Link>
                <Link href="/trabalhadores/novo/em-massa" className="button">
                  <UploadIcon />
                  Cadastro em massa
                </Link>
                </>
              )}
            </>
          }
        >
          <input type="hidden" name="companyId" value={query.companyId ?? ""} />
          <input type="hidden" name="status" value={query.status ?? ""} />
          <input type="hidden" name="fullName" value={query.fullName ?? ""} />
          <input type="hidden" name="documentNumber" value={query.documentNumber ?? ""} />
          <input type="hidden" name="employeeNumber" value={query.employeeNumber ?? ""} />
          <input type="hidden" name="jobTitle" value={query.jobTitle ?? ""} />
          <input type="hidden" name="createdDate" value={query.createdDate ?? ""} />
          {query.sort && <input type="hidden" name="sort" value={query.sort} />}
          <input type="hidden" name="pageSize" value={query.pageSize} />
        </FilterBar>

        {!checkedResult.ok ? (
          <ErrorState error={checkedResult.error} />
        ) : (
          <>
            <form id="worker-column-filters" action={basePath} method="get" className="visually-hidden">
              <input type="hidden" name="q" value={query.q ?? ""} />
              <input type="hidden" name="sort" value={query.sort ?? ""} />
              <input type="hidden" name="pageSize" value={query.pageSize} />
            </form>
            <div className="table-wrap">
              <table className="worker-table">
                <caption className="visually-hidden">Trabalhadores</caption>
                <thead>
                  <tr>
                    <th scope="col" aria-sort={sortState("fullName")}>
                      <Link href={sortHref("fullName")} className="sort-link">Nome <span aria-hidden="true">↕</span></Link>
                    </th>
                    <th scope="col" aria-sort={sortState("documentNumber")}>
                      <Link href={sortHref("documentNumber")} className="sort-link">Nº do BI <span aria-hidden="true">↕</span></Link>
                    </th>
                    <th scope="col">Nº colaborador</th>
                    <th scope="col">Função</th>
                    <th scope="col">Empresa</th>
                    <th scope="col">Estado</th>
                    <th scope="col" aria-sort={sortState("createdAt")}>
                      <Link href={sortHref("createdAt")} className="sort-link">Admitido em <span aria-hidden="true">↕</span></Link>
                    </th>
                    <th scope="col" className="cell-actions">Opções</th>
                  </tr>
                  <tr className="worker-filter-row">
                    <th><input form="worker-column-filters" name="fullName" type="search" defaultValue={query.fullName} aria-label="Filtrar por nome" placeholder="Filtrar nome" /></th>
                    <th><input form="worker-column-filters" name="documentNumber" type="search" defaultValue={query.documentNumber} aria-label="Filtrar por BI" placeholder="Filtrar BI" /></th>
                    <th><input form="worker-column-filters" name="employeeNumber" type="search" defaultValue={query.employeeNumber} aria-label="Filtrar por número de colaborador" placeholder="Filtrar nº" /></th>
                    <th><input form="worker-column-filters" name="jobTitle" type="search" defaultValue={query.jobTitle} aria-label="Filtrar por função" placeholder="Filtrar função" /></th>
                    <th>
                      <select form="worker-column-filters" name="companyId" defaultValue={query.companyId ?? ""} aria-label="Filtrar por empresa">
                        <option value="">Todas</option>
                        {companyOptions.map((company) => <option key={company.value} value={company.value}>{company.label}</option>)}
                      </select>
                    </th>
                    <th>
                      <select form="worker-column-filters" name="status" defaultValue={query.status ?? ""} aria-label="Filtrar por estado">
                        <option value="">Todos</option>
                        <option value="Active">Activo</option>
                        <option value="Inactive">Inactivo</option>
                      </select>
                    </th>
                    <th><input form="worker-column-filters" name="createdDate" type="date" defaultValue={query.createdDate} aria-label="Filtrar por data de admissão" /></th>
                    <th className="cell-actions"><button form="worker-column-filters" type="submit" className="button worker-filter-button">Filtrar</button></th>
                  </tr>
                </thead>
                <tbody>
                  {checkedResult.value.items.length === 0 ? (
                    <tr>
                      <td colSpan={8}><EmptyState title={filtered ? "Nenhum trabalhador corresponde aos filtros." : "Ainda não há trabalhadores."} /></td>
                    </tr>
                  ) : checkedResult.value.items.map((worker) => (
                    <tr key={worker.id}>
                      <td>
                        <Link href={`/trabalhadores/${worker.id}`} className="cell-title">
                          {worker.fullName}
                        </Link>
                      </td>
                      <td className="mono">{worker.documentNumber ?? "—"}</td>
                      <td className="mono">{worker.employeeNumber ?? "—"}</td>
                      <td>{worker.jobTitle ?? "—"}</td>
                      <td>{worker.companyName}</td>
                      <td>
                        <StatusBadge status={worker.status} />
                      </td>
                      <td>
                        <DateTime value={worker.createdAt} />
                      </td>
                      <td className="cell-actions">
                        <Link href={`/trabalhadores/${worker.id}`} className="icon-button" aria-label={`Abrir ${worker.fullName}`} title="Abrir">
                          <ArrowRightIcon />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={checkedResult.value} basePath={basePath} params={params} />
          </>
        )}
      </section>
    </>
  );
}
