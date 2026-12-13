import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { PageHeader } from "@/ui/listing";
import { requireUser } from "../../_lib/session";
import { TenantForm } from "./tenant-form";

export const metadata: Metadata = { title: "Plataforma" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

const guidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function PlatformPage({ searchParams }: Props) {
  const [user, params] = await Promise.all([requireUser(), searchParams]);
  if (!can(user, Permissions.PlatformTenantsManage)) {
    redirect("/");
  }

  const lookup = typeof params.id === "string" ? params.id.trim() : "";
  if (lookup && guidPattern.test(lookup)) {
    redirect(`/plataforma/organizacoes/${lookup}`);
  }

  return (
    <>
      <PageHeader title="Plataforma" description="Gestão das organizações contratantes (tenants). Só para a equipa PREVITA." />

      <section className="card">
        <h2>Nova organização</h2>
        <TenantForm />
      </section>

      <section className="card">
        <h2>Abrir organização</h2>
        <p className="muted">A API ainda não tem listagem de organizações: abra uma pelo identificador.</p>
        <form className="filter-bar" action="/plataforma">
          <div className="field">
            <label htmlFor="id">Identificador</label>
            <input id="id" name="id" defaultValue={lookup} aria-invalid={lookup ? true : undefined} aria-describedby={lookup ? "id-error" : undefined} />
            {lookup && (
              <p className="field-error" id="id-error">
                O identificador não tem o formato certo.
              </p>
            )}
          </div>
          <button type="submit" className="button">
            Abrir
          </button>
        </form>
      </section>
    </>
  );
}
