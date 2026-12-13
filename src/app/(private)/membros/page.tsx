import type { Metadata } from "next";
import Link from "next/link";
import { container } from "@/composition/container";
import { can, MemberSortFields, MemberStatuses } from "@/core/identity/domain";
import { Permissions, roleLabel, TenantRoles, type TenantRole } from "@/core/security/access";
import { filterFrom, pageQueryFrom } from "@/core/shared/paging";
import { EmptyState, ErrorState, FilterBar, PageHeader, Pagination, SelectFilter, SortHeader, StatusBadge } from "@/ui/listing";
import { checked, requireUser } from "../../_lib/session";

export const metadata: Metadata = { title: "Membros" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

const basePath = "/membros";
const roles = Object.keys(TenantRoles) as TenantRole[];

export default async function MembersPage({ searchParams }: Props) {
  const [user, raw] = await Promise.all([requireUser(), searchParams]);
  const query = {
    ...pageQueryFrom(raw, MemberSortFields),
    role: filterFrom(raw, "role", roles),
    status: filterFrom(raw, "status", MemberStatuses),
  };
  const params = { q: query.q, role: query.role, status: query.status, sort: query.sort, page: query.page > 1 ? String(query.page) : undefined };
  const result = checked(await container().listMembers(query));

  return (
    <>
      <PageHeader
        title="Membros"
        description="Pessoas com acesso à organização e os seus papéis."
        actions={
          can(user, Permissions.MembersManage) && (
            <Link href="/membros/novo" className="button button-primary">
              Adicionar membro
            </Link>
          )
        }
      />

      {raw.adicionado && (
        <div className="alert alert-success" role="status">
          <p>Membro adicionado.</p>
        </div>
      )}

      <FilterBar basePath={basePath} q={query.q} searchLabel="Pesquisar nome ou email">
        <SelectFilter name="role" label="Papel" value={query.role} options={roles.map((role) => ({ value: role, label: roleLabel(role) }))} />
        <SelectFilter
          name="status"
          label="Estado"
          value={query.status}
          options={[
            { value: "Active", label: "Activos" },
            { value: "Revoked", label: "Revogados" },
          ]}
        />
        {query.sort && <input type="hidden" name="sort" value={query.sort} />}
      </FilterBar>

      {!result.ok ? (
        <ErrorState error={result.error} />
      ) : result.value.items.length === 0 ? (
        <EmptyState title="Nenhum membro corresponde aos filtros." />
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <caption className="visually-hidden">Membros</caption>
              <thead>
                <tr>
                  <SortHeader label="Nome" field="displayName" basePath={basePath} params={params} />
                  <SortHeader label="Email" field="email" basePath={basePath} params={params} />
                  <th scope="col">Papéis</th>
                  <th scope="col">Âmbito</th>
                  <th scope="col">Estado</th>
                </tr>
              </thead>
              <tbody>
                {result.value.items.map((member) => (
                  <tr key={member.membershipId}>
                    <td>{member.displayName}</td>
                    <td>{member.email}</td>
                    <td>
                      <ul className="tag-list">
                        {member.roles.map((role) => (
                          <li key={role} className="tag">
                            {roleLabel(role)}
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td>{member.companyScope.length === 0 ? "Todas as empresas" : `${member.companyScope.length} empresa(s)`}</td>
                    <td>
                      <StatusBadge status={member.status} />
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
