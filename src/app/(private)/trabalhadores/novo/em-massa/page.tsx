import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { can } from "@/core/identity/domain";
import { freeWorkerSlots } from "@/core/organization/company";
import { Permissions } from "@/core/security/access";
import { MaxPageSize } from "@/core/shared/paging";
import { BulkWorkerForm } from "@/ui/bulk-worker-form";
import { ErrorState, PageHeader } from "@/ui/listing";
import { checked, requireUser } from "../../../../_lib/session";
import { importWorkersAction } from "./actions";

export const metadata: Metadata = { title: "Cadastro em massa" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function BulkWorkersPage({ searchParams }: Props) {
  const [user, raw] = await Promise.all([requireUser(), searchParams]);
  if (!can(user, Permissions.WorkersManage)) {
    redirect("/trabalhadores");
  }

  const companies = checked(await container().listCompanies({ page: 1, pageSize: MaxPageSize, sort: "name", status: "Active" }));
  const options = companies.ok
    ? companies.value.items.map((company) => {
        const free = freeWorkerSlots(company);
        const slots = free === null ? "sem limite" : free === 0 ? "sem vagas" : free === 1 ? "1 vaga" : `${free} vagas`;
        return { value: company.id, label: `${company.name} — ${slots}` };
      })
    : [];
  const requested = typeof raw.companyId === "string" && options.some((option) => option.value === raw.companyId) ? raw.companyId : undefined;
  const preselected = requested ?? (options.length === 1 ? options[0].value : undefined);

  return (
    <>
      <PageHeader title="Cadastro em massa" description="Importe vários colaboradores de uma só vez." />
      <section className="bulk-worker-card">
        {!companies.ok ? (
          <ErrorState error={companies.error} />
        ) : options.length === 0 ? (
          <p>Não há empresas activas onde possa cadastrar colaboradores.</p>
        ) : (
          <BulkWorkerForm action={importWorkersAction} companies={options} companyId={preselected} />
        )}
      </section>
    </>
  );
}
