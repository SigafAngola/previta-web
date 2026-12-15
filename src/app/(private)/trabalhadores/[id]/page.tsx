import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { container } from "@/composition/container";
import { can } from "@/core/identity/domain";
import { describeBirthDate, GenderLabels } from "@/core/organization/worker";
import { Permissions } from "@/core/security/access";
import { ActionForm } from "@/ui/action-form";
import { DateTime, ErrorState, PageHeader, StatusBadge } from "@/ui/listing";
import { Notice } from "@/ui/notice";
import { WorkerForm } from "@/ui/worker-form";
import { checked, requireUser } from "../../../_lib/session";
import { setWorkerActiveAction, updateWorkerAction } from "./actions";

export const metadata: Metadata = { title: "Trabalhador" };

type Props = {
  readonly params: Promise<{ id: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function WorkerPage({ params, searchParams }: Props) {
  const [user, { id }, query] = await Promise.all([requireUser(), params, searchParams]);
  if (!can(user, Permissions.WorkersRead)) {
    redirect("/");
  }

  const result = checked(await container().getWorker(id));
  if (!result.ok) {
    // 404 também para trabalhadores de outra organização ou de empresas fora do âmbito.
    if (result.error.status === 404 || result.error.status === 400) {
      notFound();
    }
    return <ErrorState error={result.error} />;
  }

  const worker = result.value;
  const inactive = worker.status === "Inactive";
  const hidden = { workerId: worker.id, version: String(worker.version) };

  return (
    <>
      <PageHeader title={worker.fullName} description="Trabalhador" actions={<Link href="/trabalhadores" className="button">Voltar</Link>} />
      <Notice
        query={query}
        messages={{
          admitido: "Trabalhador admitido.",
          alterado: "Dados guardados.",
          desactivado: "Trabalhador desactivado. A vaga ficou livre na empresa.",
          reactivado: "Trabalhador reactivado.",
        }}
      />

      <section className="card">
        <dl className="details">
          <dt>Empresa</dt>
          <dd>
            <Link href={`/empresas/${worker.companyId}`}>{worker.companyName}</Link>
          </dd>
          <dt>Nº do BI</dt>
          <dd className="mono">{worker.documentNumber ?? "—"}</dd>
          <dt>Nº do colaborador</dt>
          <dd className="mono">{worker.employeeNumber ?? "—"}</dd>
          <dt>Género</dt>
          <dd>{worker.gender ? GenderLabels[worker.gender] : "—"}</dd>
          <dt>Data de nascimento</dt>
          <dd>{worker.birthDate ? describeBirthDate(worker.birthDate) : "—"}</dd>
          <dt>Morada</dt>
          <dd>{worker.address ?? "—"}</dd>
          <dt>Telefone</dt>
          <dd>{worker.phone ?? "—"}</dd>
          <dt>Email</dt>
          <dd>{worker.email ? <a href={`mailto:${worker.email}`}>{worker.email}</a> : "—"}</dd>
          <dt>Função</dt>
          <dd>{worker.jobTitle ?? "—"}</dd>
          <dt>Estado</dt>
          <dd>
            <StatusBadge status={worker.status} />
          </dd>
          <dt>Admitido em</dt>
          <dd>
            <DateTime value={worker.createdAt} />
          </dd>
        </dl>
      </section>

      {can(user, Permissions.WorkersManage) && (
        <>
          <section className="card">
            <h2>Dados</h2>
            <WorkerForm
              action={updateWorkerAction}
              hidden={hidden}
              values={{
                fullName: worker.fullName,
                documentNumber: worker.documentNumber ?? "",
                jobTitle: worker.jobTitle ?? "",
                gender: worker.gender ?? "",
                birthDate: worker.birthDate ?? "",
                address: worker.address ?? "",
                phone: worker.phone ?? "",
                email: worker.email ?? "",
                employeeNumber: worker.employeeNumber ?? "",
              }}
              submitLabel="Guardar dados"
            />
          </section>

          <section className="card">
            <h2>{inactive ? "Reactivar" : "Desactivar"}</h2>
            <p className="muted">
              {inactive
                ? "Reactivar volta a ocupar uma vaga no limite da empresa."
                : "Desactive quando o trabalhador sair da empresa. Liberta uma vaga; o histórico mantém-se."}
            </p>
            <ActionForm
              action={setWorkerActiveAction}
              hidden={{ ...hidden, active: String(inactive) }}
              label={inactive ? "Reactivar trabalhador" : "Desactivar trabalhador"}
              pendingLabel={inactive ? "A reactivar…" : "A desactivar…"}
              tone={inactive ? "primary" : "danger"}
              confirm={inactive ? undefined : `Desactivar ${worker.fullName}?`}
            />
          </section>
        </>
      )}
    </>
  );
}
