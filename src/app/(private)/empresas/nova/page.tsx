import type { Metadata } from "next";
import Link from "next/link";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { PageHeader } from "@/ui/listing";
import { requireUser } from "../../../_lib/session";
import { CompanyForm } from "./company-form";

export const metadata: Metadata = { title: "Nova empresa" };

export default async function NewCompanyPage() {
  const user = await requireUser();

  return (
    <>
      <PageHeader title="Nova empresa" description="Registe uma empresa cliente da organização." />
      <section className="company-registration-panel">
        {can(user, Permissions.CompaniesManage) ? (
          <CompanyForm />
        ) : (
          <p>
            Não tem permissão para registar empresas. <Link href="/empresas">Voltar às empresas</Link>
          </p>
        )}
      </section>
    </>
  );
}
