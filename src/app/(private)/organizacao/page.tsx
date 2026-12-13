import type { Metadata } from "next";
import { roleLabel } from "@/core/security/access";
import { PageHeader } from "@/ui/listing";
import { selectTenantAction } from "../../actions";
import { requireUser } from "../../_lib/session";

export const metadata: Metadata = { title: "Escolher organização" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ChooseTenantPage({ searchParams }: Props) {
  const [user, params] = await Promise.all([requireUser(), searchParams]);

  return (
    <>
      <PageHeader title="Escolher organização" description="Pertence a várias organizações. Escolha com qual quer trabalhar agora." />
      {params.erro && (
        <div className="alert alert-error" role="alert">
          <p>Não foi possível mudar para essa organização. Escolha outra.</p>
        </div>
      )}
      {user.memberships.length === 0 ? (
        <section className="card">
          <p>A sua conta não pertence a nenhuma organização.</p>
        </section>
      ) : (
        <ul className="option-list">
          {user.memberships.map((membership) => (
            <li key={membership.membershipId} className="card option">
              <div>
                <strong className="mono">{membership.tenantId}</strong>
                <p className="muted">{membership.roles.map(roleLabel).join(", ")}</p>
              </div>
              <form action={selectTenantAction}>
                <input type="hidden" name="tenantId" value={membership.tenantId} />
                <button type="submit" className={membership.tenantId === user.activeTenantId ? "button" : "button button-primary"}>
                  {membership.tenantId === user.activeTenantId ? "Actual" : "Escolher"}
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
