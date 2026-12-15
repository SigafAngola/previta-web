import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { MaxPageSize } from "@/core/shared/paging";
import { ExamRequestForm } from "@/ui/exam-request-form";
import { ErrorState, PageHeader } from "@/ui/listing";
import { checked, requireUser } from "../../../_lib/session";
import { requestExamAction } from "../actions";

export const metadata: Metadata = { title: "Solicitar exame" };
type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function NewExamPage({ searchParams }: Props) {
  const [user, raw] = await Promise.all([requireUser(), searchParams]);
  if (!can(user, Permissions.ClinicalExamsManage)) redirect("/exames");

  const app = container();
  const [workersResult, typesResult] = await Promise.all([
    app.listWorkers({ page: 1, pageSize: MaxPageSize, status: "Active", sort: "fullName" }),
    app.listExamTypes({ page: 1, pageSize: MaxPageSize, status: "Active", sort: "name" }),
  ]);
  const workers = checked(workersResult);
  const types = checked(typesResult);
  if (!workers.ok) return <ErrorState error={workers.error} />;
  if (!types.ok) return <ErrorState error={types.error} />;

  const allWorkers = [...workers.value.items];
  for (let page = 2; page <= workers.value.totalPages; page += 1) {
    const nextPage = checked(await app.listWorkers({ page, pageSize: MaxPageSize, status: "Active", sort: "fullName" }));
    if (!nextPage.ok) return <ErrorState error={nextPage.error} />;
    allWorkers.push(...nextPage.value.items);
  }

  const workerId = typeof raw.workerId === "string" ? raw.workerId : undefined;
  const workerOptions = allWorkers.map((worker) => ({ value: worker.id, label: `${worker.fullName}${worker.documentNumber ? ` — ${worker.documentNumber}` : ""}` }));
  const typeOptions = types.value.items.map((type) => ({ value: type.id, label: type.name }));

  return (
    <>
      <PageHeader title="Solicitar exame" description={can(user, Permissions.ClinicalExamsSchedule) ? "Associe exames complementares a um trabalhador activo e, se quiser, marque já a data." : "Peça os exames de um trabalhador activo. A clínica marca a data e a hora."} actions={<Link href="/exames" className="button">Voltar</Link>} />
      <section className="panel">
        {typeOptions.length === 0 ? (
          <p className="muted">Não há tipos de exame activos. Gere o catálogo antes de solicitar exames.</p>
        ) : (
          <ExamRequestForm
            action={requestExamAction}
            workers={workerOptions}
            workerId={workerOptions.some((worker) => worker.value === workerId) ? workerId : undefined}
            examTypes={typeOptions}
            canSchedule={can(user, Permissions.ClinicalExamsSchedule)}
          />
        )}
      </section>
    </>
  );
}
