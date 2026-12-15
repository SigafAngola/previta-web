import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { can } from "@/core/identity/domain";
import { CompanySortFields, CompanyStatuses } from "@/core/organization/company";
import { Permissions } from "@/core/security/access";
import { filterFrom, pageQueryFrom } from "@/core/shared/paging";
import { ArrowRightIcon, PlusIcon } from "@/ui/icons";
import { DateTime, EmptyState, ErrorState, FilterBar, PageHeader, Pagination, SortHeader, StatusBadge, StatusTabs } from "@/ui/listing";
import { checked, requireUser } from "../../_lib/session";

export const metadata: Metadata = { title: "Empresas" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

const basePath = "/empresas";

export default async function CompaniesPage({ searchParams }: Props) {
  const [user, raw] = await Promise.all([requireUser(), searchParams]);
  // Sem a permissão, a API recusaria: volta ao painel.
  if (!can(user, Permissions.CompaniesRead)) {
    redirect("/");
  }
  const query = { ...pageQueryFrom(raw, CompanySortFields), status: filterFrom(raw, "status", CompanyStatuses) };
  const params = { q: query.q, status: query.status, sort: query.sort, page: query.page > 1 ? String(query.page) : undefined };
  const result = checked(await container().listCompanies(query));

  const canManage = can(user, Permissions.CompaniesManage);

  return (
    <>
      <PageHeader title="Empresas" description="Empresas clientes da organização. Quem tem âmbito limitado só vê as suas." />

      <StatusTabs
        label="Estado das empresas"
        basePath={basePath}
        params={params}
        value={query.status}
        allLabel="Todas"
        options={[
          { value: "Active", label: "Activas" },
          { value: "Inactive", label: "Inactivas" },
        ]}
      />

      <section className="panel">
        <FilterBar
          basePath={basePath}
          q={query.q}
          searchLabel="Pesquisar nome ou NIF"
          actions={
            canManage && (
              <Link href="/empresas/nova" className="button button-primary">
                <PlusIcon />
                Empresa
              </Link>
            )
          }
        >
          {query.status && <input type="hidden" name="status" value={query.status} />}
          {query.sort && <input type="hidden" name="sort" value={query.sort} />}
        </FilterBar>

        {!result.ok ? (
          <ErrorState error={result.error} />
        ) : result.value.items.length === 0 ? (
          <EmptyState title={query.q || query.status ? "Nenhuma empresa corresponde aos filtros." : "Ainda não há empresas."} />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <caption className="visually-hidden">Empresas</caption>
                <thead>
                  <tr>
                    <SortHeader label="Empresa" field="name" basePath={basePath} params={params} />
                    <SortHeader label="NIF" field="taxNumber" basePath={basePath} params={params} />
                    <th scope="col">Trabalhadores</th>
                    <th scope="col">Estado</th>
                    <SortHeader label="Registada em" field="createdAt" basePath={basePath} params={params} />
                    <th scope="col" className="cell-actions">
                      Opções
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {result.value.items.map((company) => (
                    <tr key={company.id}>
                      <td>
                        <Link href={`/empresas/${company.id}`} className="company-cell">
                          {company.hasLogo ? (
                            // eslint-disable-next-line @next/next/no-img-element -- servido pela rota autenticada /empresas/[id]/logo
                            <img src={`/empresas/${company.id}/logo`} alt="" className="company-thumb" width={36} height={36} loading="lazy" />
                          ) : (
                            <span className="company-thumb company-thumb-empty" aria-hidden="true">
                              {company.name.charAt(0)}
                            </span>
                          )}
                          <span className="cell-title">{company.name}</span>
                        </Link>
                      </td>
                      <td className="mono">{company.taxNumber}</td>
                      <td>
                        {company.activeWorkers}
                        <span className="muted"> {company.maxWorkers === null ? "· sem limite" : `de ${company.maxWorkers}`}</span>
                      </td>
                      <td>
                        <StatusBadge status={company.status} />
                      </td>
                      <td>
                        <DateTime value={company.createdAt} />
                      </td>
                      <td className="cell-actions">
                        <Link href={`/empresas/${company.id}`} className="icon-button" aria-label={`Abrir ${company.name}`} title="Abrir">
                          <ArrowRightIcon />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={result.value} basePath={basePath} params={params} />
          </>
        )}
      </section>
    </>
  );
}
