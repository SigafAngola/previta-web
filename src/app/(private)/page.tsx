import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { can, mustChooseTenant } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { PageHeader } from "@/ui/listing";
import { checked, requireUser } from "../_lib/session";

export const metadata: Metadata = { title: "Painel" };

export default async function DashboardPage() {
  const user = await requireUser();
  if (mustChooseTenant(user)) {
    redirect("/organizacao");
  }

  const app = container();
  // Totais com pageSize=1: a API devolve totalCount sem trazer a lista.
  const [companies, members] = await Promise.all([
    can(user, Permissions.CompaniesRead) ? app.listCompanies({ page: 1, pageSize: 1 }).then(checked) : null,
    can(user, Permissions.MembersRead) ? app.listMembers({ page: 1, pageSize: 1 }).then(checked) : null,
  ]);

  const isPlatform = can(user, Permissions.PlatformTenantsManage);

  return (
    <>
      <PageHeader title={`Olá, ${user.displayName.split(" ")[0]}`} description="Resumo da sua organização no PREVITA." />

      <div className="card-grid">
        {companies?.ok && (
          <Link href="/empresas" className="card stat">
            <span className="muted">Empresas</span>
            <span className="stat-value">{companies.value.totalCount}</span>
          </Link>
        )}
        {members?.ok && (
          <Link href="/membros" className="card stat">
            <span className="muted">Membros</span>
            <span className="stat-value">{members.value.totalCount}</span>
          </Link>
        )}
        {isPlatform && (
          <Link href="/plataforma" className="card stat">
            <span className="muted">Plataforma</span>
            <span className="stat-value">Organizações</span>
          </Link>
        )}
      </div>

      {!companies && !members && !isPlatform && (
        <section className="card">
          <h2>Ainda sem módulos disponíveis</h2>
          <p className="muted">
            Os seus papéis ainda não dão acesso a módulos nesta fase. Os módulos de saúde ocupacional chegam nas próximas versões.
          </p>
        </section>
      )}
    </>
  );
}
