import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { can } from "@/core/identity/domain";
import { freeWorkerSlots } from "@/core/organization/company";
import { Permissions } from "@/core/security/access";
import { MaxPageSize } from "@/core/shared/paging";
import { ErrorState, PageHeader } from "@/ui/listing";
import { WorkerForm } from "@/ui/worker-form";
import { checked, requireUser } from "../../../_lib/session";
import { createWorkerAction } from "./actions";
import { lookupWorkerIdentityAction } from "../../../_lib/angola-identity-actions";

export const metadata: Metadata = { title: "Admitir trabalhador" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function NewWorkerPage({ searchParams }: Props) {
  const [user, raw] = await Promise.all([requireUser(), searchParams]);
  if (!can(user, Permissions.WorkersManage)) {
    redirect("/trabalhadores");
  }

  // Só empresas activas admitem trabalhadores; a API limita-as ao âmbito de quem pede.
  const companies = checked(await container().listCompanies({ page: 1, pageSize: MaxPageSize, sort: "name", status: "Active" }));
  const options = companies.ok
    ? companies.value.items.map((company) => {
        const free = freeWorkerSlots(company);
        const slots = free === null ? "sem limite" : free === 0 ? "sem vagas" : free === 1 ? "1 vaga" : `${free} vagas`;
        return { value: company.id, label: `${company.name} — ${slots}` };
      })
    : [];
  // Vinda de uma empresa (?companyId=), ou a única empresa disponível: já fica escolhida.
  const requested = typeof raw.companyId === "string" && options.some((o) => o.value === raw.companyId) ? raw.companyId : undefined;
  const preselected = requested ?? (options.length === 1 ? options[0].value : undefined);

  return (
    <>
      <PageHeader title="Cadastrar colaborador" description="Registe os dados do colaborador numa empresa." />
      <section className="worker-registration-panel">
        {!companies.ok ? (
          <ErrorState error={companies.error} />
        ) : options.length === 0 ? (
          <p>
            Não há empresas activas onde possa admitir trabalhadores. <Link href="/empresas">Ver empresas</Link>
          </p>
        ) : (
          <WorkerForm action={createWorkerAction} lookupAction={lookupWorkerIdentityAction} companies={options} companyId={preselected} submitLabel="Criar" cancelHref="/trabalhadores" />
        )}
      </section>
    </>
  );
}
