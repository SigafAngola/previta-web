import type { Metadata } from "next";
import Link from "next/link";
import { container } from "@/composition/container";
import { can } from "@/core/identity/domain";
import { CompanySortFields, CompanyStatuses } from "@/core/organization/company";
import { Permissions } from "@/core/security/access";
import { filterFrom, pageQueryFrom } from "@/core/shared/paging";
import { DateTime, EmptyState, ErrorState, FilterBar, PageHeader, Pagination, SelectFilter, SortHeader, StatusBadge } from "@/ui/listing";
import { checked, requireUser } from "../../_lib/session";

export const metadata: Metadata = { title: "Empresas" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

const basePath = "/empresas";

export default async function CompaniesPage({ searchParams }: Props) {
  const [user, raw] = await Promise.all([requireUser(), searchParams]);
  const query = { ...pageQueryFrom(raw, CompanySortFields), status: filterFrom(raw, "status", CompanyStatuses) };
  const params = { q: query.q, status: query.status, sort: query.sort, page: query.page > 1 ? String(query.page) : undefined };
  const result = checked(await container().listCompanies(query));

  return (
    <>
      <PageHeader
        title="Empresas"
        description="Empresas clientes da organização. Quem tem âmbito limitado só vê as suas."
        actions={
          can(user, Permissions.CompaniesManage) && (
            <Link href="/empresas/nova" className="button button-primary">
              Nova empresa
            </Link>
          )
        }
      />

      <FilterBar basePath={basePath} q={query.q} searchLabel="Pesquisar nome ou NIF">
        <SelectFilter
          name="status"
          label="Estado"
          value={query.status}
          options={[
            { value: "Active", label: "Activas" },
            { value: "Inactive", label: "Inactivas" },
          ]}
        />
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
                  <SortHeader label="Nome" field="name" basePath={basePath} params={params} />
                  <SortHeader label="NIF" field="taxNumber" basePath={basePath} params={params} />
                  <th scope="col">Estado</th>
                  <SortHeader label="Registada em" field="createdAt" basePath={basePath} params={params} />
                </tr>
              </thead>
              <tbody>
                {result.value.items.map((company) => (
                  <tr key={company.id}>
                    <td>
                      <Link href={`/empresas/${company.id}`}>{company.name}</Link>
                    </td>
                    <td className="mono">{company.taxNumber}</td>
                    <td>
                      <StatusBadge status={company.status} />
                    </td>
                    <td>
                      <DateTime value={company.createdAt} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={result.value} basePath={basePath} params={params} />
        </>
      )}
    </>
  );
}
