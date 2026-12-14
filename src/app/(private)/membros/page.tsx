import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { can, MemberSortFields, MemberStatuses } from "@/core/identity/domain";
import { Permissions, roleLabel, TenantRoleNames } from "@/core/security/access";
import { filterFrom, pageQueryFrom } from "@/core/shared/paging";
import { ArrowRightIcon, PlusIcon } from "@/ui/icons";
import { EmptyState, ErrorState, FilterBar, PageHeader, Pagination, SelectFilter, SortHeader, StatusBadge, StatusTabs } from "@/ui/listing";
import { Notice } from "@/ui/notice";
import { checked, requireUser } from "../../_lib/session";

export const metadata: Metadata = { title: "Membros" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

const basePath = "/membros";
const roles = TenantRoleNames;

export default async function MembersPage({ searchParams }: Props) {
  const [user, raw] = await Promise.all([requireUser(), searchParams]);
  // Sem a permissão (utilizador), a API recusaria: volta ao painel.
  if (!can(user, Permissions.MembersRead)) {
    redirect("/");
  }
  const query = {
    ...pageQueryFrom(raw, MemberSortFields),
    role: filterFrom(raw, "role", roles),
    status: filterFrom(raw, "status", MemberStatuses),
  };
  const params = { q: query.q, role: query.role, status: query.status, sort: query.sort, page: query.page > 1 ? String(query.page) : undefined };
  const result = checked(await container().listMembers(query));

  return (
    <>
      <PageHeader title="Membros" description="Pessoas com acesso à organização e o papel de cada uma. Um administrador de empresa só vê os membros das suas empresas." />

      <Notice query={raw} messages={{ adicionado: "Membro adicionado.", revogado: "Acesso do membro revogado." }} />

      <StatusTabs
        label="Estado dos membros"
        basePath={basePath}
        params={params}
        value={query.status}
        allLabel="Todos"
        options={[
          { value: "Active", label: "Activos" },
          { value: "Revoked", label: "Revogados" },
        ]}
      />

      <section className="panel">
        <FilterBar
          basePath={basePath}
          q={query.q}
          searchLabel="Pesquisar nome ou email"
          actions={
            can(user, Permissions.MembersManage) && (
              <Link href="/membros/novo" className="button button-primary">
                <PlusIcon />
                Membro
              </Link>
            )
          }
        >
          <SelectFilter name="role" label="Papel" value={query.role} options={roles.map((role) => ({ value: role, label: roleLabel(role) }))} />
          {query.status && <input type="hidden" name="status" value={query.status} />}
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
                    <th scope="col">Papel</th>
                    <th scope="col">Empresas</th>
                    <th scope="col">Estado</th>
                    <th scope="col" className="cell-actions">
                      Opções
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {result.value.items.map((member) => (
                    <tr key={member.membershipId}>
                      <td>
                        <Link href={`/membros/${member.membershipId}`} className="cell-title">
                          {member.displayName}
                        </Link>
                      </td>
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
                      <td>{member.companyScope.length === 0 ? "Todas as empresas" : member.companyScope.length === 1 ? "1 empresa" : `${member.companyScope.length} empresas`}</td>
                      <td>
                        <StatusBadge status={member.status} />
                      </td>
                      <td className="cell-actions">
                        <Link href={`/membros/${member.membershipId}`} className="icon-button" aria-label={`Abrir ${member.displayName}`} title="Abrir">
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
