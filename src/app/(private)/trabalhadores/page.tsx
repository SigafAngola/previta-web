import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { can } from "@/core/identity/domain";
import { WorkerSortFields, WorkerStatuses } from "@/core/organization/worker";
import { Permissions } from "@/core/security/access";
import { filterFrom, MaxPageSize, pageQueryFrom } from "@/core/shared/paging";
import { ArrowRightIcon, BuildingIcon, PlusIcon, UploadIcon, UsersIcon } from "@/ui/icons";
import { DateTime, EmptyState, ErrorState, FilterBar, PageHeader, Pagination, SelectFilter, SortHeader, StatusBadge } from "@/ui/listing";
import { Notice } from "@/ui/notice";
import { checked, requireUser } from "../../_lib/session";

export const metadata: Metadata = { title: "Trabalhadores" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

const basePath = "/trabalhadores";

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
  };
  const params = {
    q: query.q,
    status: query.status,
    companyId: query.companyId,
    sort: query.sort,
    page: query.page > 1 ? String(query.page) : undefined,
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
  const filtered = Boolean(query.q || query.status || query.companyId);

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
            canManage && (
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
            )
          }
        >
          <SelectFilter name="companyId" label="Empresa" allLabel="Todas as empresas" value={query.companyId} options={companyOptions} />
          {query.status && <input type="hidden" name="status" value={query.status} />}
          {query.sort && <input type="hidden" name="sort" value={query.sort} />}
        </FilterBar>

        {!checkedResult.ok ? (
          <ErrorState error={checkedResult.error} />
        ) : checkedResult.value.items.length === 0 ? (
          <EmptyState title={filtered ? "Nenhum trabalhador corresponde aos filtros." : "Ainda não há trabalhadores."} />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <caption className="visually-hidden">Trabalhadores</caption>
                <thead>
                  <tr>
                    <SortHeader label="Nome" field="fullName" basePath={basePath} params={params} />
                    <SortHeader label="Documento" field="documentNumber" basePath={basePath} params={params} />
                    <th scope="col">Função</th>
                    <th scope="col">Empresa</th>
                    <th scope="col">Estado</th>
                    <SortHeader label="Admitido em" field="createdAt" basePath={basePath} params={params} />
                    <th scope="col" className="cell-actions">
                      Opções
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {checkedResult.value.items.map((worker) => (
                    <tr key={worker.id}>
                      <td>
                        <Link href={`/trabalhadores/${worker.id}`} className="cell-title">
                          {worker.fullName}
                        </Link>
                      </td>
                      <td className="mono">{worker.documentNumber ?? "—"}</td>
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
