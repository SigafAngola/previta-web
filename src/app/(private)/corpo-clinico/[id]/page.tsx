import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { ClinicalRoleLabels } from "@/core/clinical/staff";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { ProfessionalProfileForm } from "@/ui/clinical-staff-form";
import { AlertIcon } from "@/ui/icons";
import { DateTime, ErrorState, PageHeader, StatusBadge } from "@/ui/listing";
import { Notice } from "@/ui/notice";
import { checked, requireUser } from "../../../_lib/session";
import { updateProfessionalProfileAction } from "./actions";

export const metadata: Metadata = { title: "Profissional do corpo clínico" };

type Props = {
  readonly params: Promise<{ id: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ClinicalProfessionalPage({ params, searchParams }: Props) {
  const [user, { id }, query] = await Promise.all([requireUser(), params, searchParams]);
  if (!can(user, Permissions.ClinicalStaffRead)) {
    redirect("/");
  }

  const result = checked(await container().getClinicalProfessional(id));
  if (!result.ok) {
    return (
      <>
        <PageHeader title="Profissional do corpo clínico" actions={<Link href="/corpo-clinico" className="button">Voltar</Link>} />
        <ErrorState error={result.error} />
      </>
    );
  }

  const professional = result.value;
  return (
    <>
      <PageHeader title={professional.displayName} description={ClinicalRoleLabels[professional.role]} actions={<Link href="/corpo-clinico" className="button">Voltar</Link>} />
      <Notice query={query} messages={{ guardado: "Registo profissional guardado." }} />
      {!professional.registered && (
        <div className="banner" role="status">
          <AlertIcon />
          <p>
            <strong>Ainda sem cédula profissional</strong>
            Registe-a para identificar quem realiza os exames e assina a ficha de aptidão.
          </p>
        </div>
      )}
      <section className="exam-detail-grid">
        <div className="card">
          <h2>Dados</h2>
          <dl className="details">
            <dt>Email</dt><dd>{professional.email}</dd>
            <dt>Cédula</dt><dd>{professional.licenseNumber ?? "—"}</dd>
            <dt>Especialidade</dt><dd>{professional.specialty ?? "—"}</dd>
            <dt>Telefone</dt><dd>{professional.phone ?? "—"}</dd>
            <dt>Estado</dt><dd><StatusBadge status={professional.status} /></dd>
            <dt>Exames concluídos</dt><dd>{professional.examsCompleted}</dd>
            <dt>Na organização desde</dt><dd><DateTime value={professional.joinedAt} /></dd>
          </dl>
          {can(user, Permissions.MembersManage) && (
            <p className="muted">
              Para mudar o papel ou revogar o acesso, use <Link href={`/membros/${encodeURIComponent(professional.membershipId)}`}>Membros</Link>.
            </p>
          )}
        </div>
        {can(user, Permissions.ClinicalStaffManage) && (
          <div className="card">
            <h2>Registo profissional</h2>
            <ProfessionalProfileForm action={updateProfessionalProfileAction} professional={professional} />
          </div>
        )}
      </section>
    </>
  );
}
