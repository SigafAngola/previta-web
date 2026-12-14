import type { Metadata } from "next";
import Link from "next/link";
import { container } from "@/composition/container";
import { can, isScoped } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { MaxPageSize } from "@/core/shared/paging";
import { PageHeader } from "@/ui/listing";
import { MemberForm } from "@/ui/member-form";
import { checked, requireUser } from "../../../_lib/session";
import { addMemberAction } from "./actions";

export const metadata: Metadata = { title: "Adicionar membro" };

export default async function NewMemberPage() {
  const user = await requireUser();
  if (!can(user, Permissions.MembersManage)) {
    return (
      <>
        <PageHeader title="Adicionar membro" />
        <section className="card">
          <p>
            Não tem permissão para adicionar membros. <Link href="/membros">Voltar aos membros</Link>
          </p>
        </section>
      </>
    );
  }

  // Até 100 empresas para o âmbito; com mais, a escolha passa a ser por pesquisa numa versão seguinte.
  const companies = checked(await container().listCompanies({ page: 1, pageSize: MaxPageSize, sort: "name" }));

  return (
    <>
      <PageHeader title="Adicionar membro" description="Dê acesso à organização a uma pessoa e escolha o que pode fazer." />
      <section className="card">
        <MemberForm
          action={addMemberAction}
          cancelHref="/membros"
          companies={companies.ok ? companies.value.items : []}
          canGrantAdmin={can(user, Permissions.OrganizationManage)}
          scopedEditor={isScoped(user)}
        />
      </section>
    </>
  );
}
