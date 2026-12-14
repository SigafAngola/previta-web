import type { Metadata } from "next";
import { container } from "@/composition/container";
import { activeMembership, can, OrganizationNameMaxLength } from "@/core/identity/domain";
import { Permissions, roleLabel } from "@/core/security/access";
import { DateTime, ErrorState, PageHeader, StatusBadge } from "@/ui/listing";
import { NameForm } from "@/ui/name-form";
import { Notice } from "@/ui/notice";
import { selectTenantAction } from "../../actions";
import { checked, requireUser } from "../../_lib/session";
import { renameOrganizationAction } from "./actions";

export const metadata: Metadata = { title: "Organização" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

/** A organização activa (dados e nome, para administradores) e a escolha entre organizações, para quem tem várias. */
export default async function OrganizationPage({ searchParams }: Props) {
  const [user, params] = await Promise.all([requireUser(), searchParams]);
  const membership = activeMembership(user);
  // Sem organização activa, a API responderia TENANT.REQUIRED: só se mostra a escolha.
  const organization = membership ? checked(await container().getOrganization()) : null;
  const choosing = !membership || user.memberships.length > 1;

  return (
    <>
      <PageHeader
        title={membership ? "Organização" : "Escolher organização"}
        description={membership ? "Dados da organização com que está a trabalhar." : "Pertence a várias organizações. Escolha com qual quer trabalhar agora."}
      />
      <Notice query={params} messages={{ alterada: "Nome da organização guardado." }} />
      {params.erro && (
        <div className="alert alert-error" role="alert">
          <p>Não foi possível mudar para essa organização. Escolha outra.</p>
        </div>
      )}

      {organization && !organization.ok && <ErrorState error={organization.error} />}
      {organization?.ok && (
        <>
          <section className="card">
            <dl className="details">
              <dt>Nome</dt>
              <dd>{organization.value.name}</dd>
              <dt>Código</dt>
              <dd className="mono">{organization.value.code}</dd>
              <dt>Estado</dt>
              <dd>
                <StatusBadge status={organization.value.status} />
              </dd>
              <dt>Criada em</dt>
              <dd>
                <DateTime value={organization.value.createdAt} />
              </dd>
              <dt>O seu papel</dt>
              <dd>{membership?.roles.map(roleLabel).join(", ")}</dd>
            </dl>
          </section>

          {can(user, Permissions.OrganizationManage) && (
            <section className="card">
              <h2>Nome</h2>
              <p className="muted">É o nome que todos os membros vêem. O código não muda.</p>
              <NameForm
                action={renameOrganizationAction}
                name={organization.value.name}
                maxLength={OrganizationNameMaxLength}
                hidden={{ version: String(organization.value.version) }}
              />
            </section>
          )}
        </>
      )}

      {choosing &&
        (user.memberships.length === 0 ? (
          <section className="card">
            <p>A sua conta não pertence a nenhuma organização.</p>
          </section>
        ) : (
          <section className="panel">
            <h2 className="panel-title">As suas organizações</h2>
            <ul className="option-list">
              {user.memberships.map((m) => (
                <li key={m.membershipId} className="card option">
                  <div>
                    <strong>{m.tenantName}</strong> <span className="muted mono">{m.tenantCode}</span>
                    {m.tenantStatus !== "Active" && <StatusBadge status={m.tenantStatus} />}
                    <p className="muted">{m.roles.map(roleLabel).join(", ")}</p>
                  </div>
                  <form action={selectTenantAction}>
                    <input type="hidden" name="tenantId" value={m.tenantId} />
                    <button type="submit" className={m.tenantId === user.activeTenantId ? "button" : "button button-primary"}>
                      {m.tenantId === user.activeTenantId ? "Actual" : "Escolher"}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        ))}
    </>
  );
}
