import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { container } from "@/composition/container";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { DateTime, ErrorState, PageHeader, StatusBadge } from "@/ui/listing";
import { MemberForm } from "@/ui/member-form";
import { checked, requireUser } from "../../../../_lib/session";
import { addTenantMemberAction } from "../../actions";

export const metadata: Metadata = { title: "Organização" };

type Props = {
  readonly params: Promise<{ id: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function TenantPage({ params, searchParams }: Props) {
  const [user, { id }, query] = await Promise.all([requireUser(), params, searchParams]);
  if (!can(user, Permissions.PlatformTenantsManage)) {
    redirect("/");
  }

  const result = checked(await container().getTenant(id));
  if (!result.ok) {
    if (result.error.status === 404 || result.error.status === 400) {
      notFound();
    }
    return <ErrorState error={result.error} />;
  }

  const tenant = result.value;
  return (
    <>
      <PageHeader title={tenant.name} description="Organização contratante" actions={<Link href="/plataforma" className="button">Voltar</Link>} />
      {query.criada && (
        <div className="alert alert-success" role="status">
          <p>Organização criada. Adicione agora o primeiro administrador.</p>
        </div>
      )}
      {query.membro && (
        <div className="alert alert-success" role="status">
          <p>Membro adicionado.</p>
        </div>
      )}

      <section className="card">
        <dl className="details">
          <dt>Código</dt>
          <dd className="mono">{tenant.code}</dd>
          <dt>Estado</dt>
          <dd>
            <StatusBadge status={tenant.status} />
          </dd>
          <dt>Criada em</dt>
          <dd>
            <DateTime value={tenant.createdAt} />
          </dd>
          <dt>Identificador</dt>
          <dd className="mono">{tenant.id}</dd>
        </dl>
      </section>

      <section className="card">
        <h2>Adicionar membro</h2>
        <p className="muted">
          Normalmente o primeiro membro é o Administrador da organização, que depois gere o resto da equipa. Uma organização nova fica
          suspensa até o administrador submeter a licença em Licenças.
        </p>
        <MemberForm action={addTenantMemberAction} cancelHref="/plataforma" companies={[]} canGrantAdmin scopedEditor={false} hidden={{ tenantId: tenant.id }} />
      </section>
    </>
  );
}
