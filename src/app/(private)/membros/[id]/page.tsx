import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { container } from "@/composition/container";
import { can, isScoped } from "@/core/identity/domain";
import { Permissions, roleLabel } from "@/core/security/access";
import { MaxPageSize } from "@/core/shared/paging";
import { ActionForm } from "@/ui/action-form";
import { ErrorState, PageHeader, StatusBadge } from "@/ui/listing";
import { MemberAccessForm } from "@/ui/member-access-form";
import { Notice } from "@/ui/notice";
import { checked, requireUser } from "../../../_lib/session";
import { changeMemberAccessAction, revokeMemberAction } from "./actions";

export const metadata: Metadata = { title: "Membro" };

type Props = {
  readonly params: Promise<{ id: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function MemberPage({ params, searchParams }: Props) {
  const [user, { id }, query] = await Promise.all([requireUser(), params, searchParams]);
  if (!can(user, Permissions.MembersRead)) {
    redirect("/");
  }

  const result = checked(await container().getMember(id));
  if (!result.ok) {
    // 404 também para membros de outra organização: a API não revela que existem.
    if (result.error.status === 404 || result.error.status === 400) {
      notFound();
    }
    return <ErrorState error={result.error} />;
  }

  const member = result.value;
  const self = member.userId === user.id;
  const editable = can(user, Permissions.MembersManage) && member.status === "Active" && !self;
  // Até 100 empresas, como no formulário de novo membro. Só para mostrar nomes e escolher o âmbito.
  const companies = can(user, Permissions.CompaniesRead)
    ? checked(await container().listCompanies({ page: 1, pageSize: MaxPageSize, sort: "name" }))
    : null;
  const companyList = companies?.ok ? companies.value.items : [];
  const companyName = new Map(companyList.map((c) => [c.id, c.name]));

  return (
    <>
      <PageHeader title={member.displayName} description="Membro da organização" actions={<Link href="/membros" className="button">Voltar</Link>} />
      <Notice query={query} messages={{ alterado: "Acesso do membro guardado." }} />

      <section className="card">
        <dl className="details">
          <dt>Email</dt>
          <dd>{member.email}</dd>
          <dt>Estado</dt>
          <dd>
            <StatusBadge status={member.status} />
          </dd>
          <dt>Papel</dt>
          <dd>
            <ul className="tag-list">
              {member.roles.map((role) => (
                <li key={role} className="tag">
                  {roleLabel(role)}
                </li>
              ))}
            </ul>
          </dd>
          <dt>Empresas</dt>
          <dd>
            {member.companyScope.length === 0
              ? "Todas as empresas"
              : member.companyScope.map((companyId) => companyName.get(companyId) ?? companyId).join(", ")}
          </dd>
        </dl>
      </section>

      {self && (
        <section className="card">
          <p className="muted">Este é o seu próprio acesso. Para o alterar, peça a outro administrador da organização.</p>
        </section>
      )}

      {editable && (
        <>
          <section className="card">
            <h2>Acesso</h2>
            <p className="muted">O papel define o que o membro pode fazer; as empresas limitam onde o pode fazer.</p>
            <MemberAccessForm
              action={changeMemberAccessAction}
              membershipId={member.membershipId}
              version={member.version}
              roles={member.roles}
              companyScope={member.companyScope}
              companies={companyList}
              canGrantAdmin={can(user, Permissions.OrganizationManage)}
              scopedEditor={isScoped(user)}
            />
          </section>

          <section className="card">
            <h2>Revogar acesso</h2>
            <p className="muted">O membro perde de imediato o acesso a esta organização. A conta dele mantém-se para outras organizações.</p>
            <ActionForm
              action={revokeMemberAction}
              hidden={{ membershipId: member.membershipId, version: String(member.version) }}
              label="Revogar acesso"
              pendingLabel="A revogar…"
              tone="danger"
              confirm={`Revogar o acesso de ${member.displayName}?`}
            />
          </section>
        </>
      )}
    </>
  );
}
