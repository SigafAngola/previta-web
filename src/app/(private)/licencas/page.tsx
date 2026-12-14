import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { LicenseStatusLabels, type LicenseStatus } from "@/core/billing/license";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { MaxPageSize } from "@/core/shared/paging";
import { DateTime, ErrorState, PageHeader } from "@/ui/listing";
import { ApproveLicenseForm, RejectLicenseForm } from "@/ui/license-review-form";
import { SubmitLicenseForm } from "@/ui/license-form";
import { Notice } from "@/ui/notice";
import { checked, requireUser } from "../../_lib/session";
import { approveLicenseAction, rejectLicenseAction, submitLicenseAction } from "./actions";

export const metadata: Metadata = { title: "Licenças" };
type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function LicensesPage({ searchParams }: Props) {
  const [user, raw] = await Promise.all([requireUser(), searchParams]);
  if (!can(user, Permissions.OrganizationManage)) redirect("/");

  const companyId = typeof raw.companyId === "string" ? raw.companyId : undefined;
  const companies = checked(await container().listCompanies({ page: 1, pageSize: MaxPageSize, sort: "name" }));
  const companyOptions = companies.ok ? companies.value.items.map((company) => ({ value: company.id, label: company.name })) : [];
  const result = checked(companyId ? await container().listCompanyLicenses(companyId) : await container().listOrganizationLicenses());

  return (
    <>
      <PageHeader title="Licenças" description="Comprovativos de pagamento, validade e aprovação de licenças." />
      <Notice query={raw} messages={{ submetida: "Comprovativo submetido.", aprovada: "Licença aprovada.", rejeitada: "Licença rejeitada." }} />

      <section className="card">
        <h2>Submeter comprovativo</h2>
        <SubmitLicenseForm action={submitLicenseAction} companyId={companyId} companies={companyOptions} />
      </section>

      <section className="panel">
        <h2 className="panel-title">Histórico</h2>
        {!result.ok ? (
          <ErrorState error={result.error} />
        ) : result.value.length === 0 ? (
          <p className="muted">Ainda não existe nenhum comprovativo.</p>
        ) : (
          <div className="license-list">
            {result.value.map((license) => {
              const status = license.status as LicenseStatus;
              const label = status in LicenseStatusLabels ? LicenseStatusLabels[status] : license.status;
              return (
                <article className="license-card" key={license.id}>
                  <div className="license-card-head">
                    <div>
                      <strong>{license.proofName}</strong>
                      <p className="muted">Submetida em <DateTime value={license.submittedAt} /></p>
                    </div>
                    <span className={`badge ${status === "Approved" ? "badge-success" : status === "Rejected" ? "badge-neutral" : "badge-warning"}`}>{label}</span>
                  </div>
                  <dl className="details">
                    <dt>Alvo</dt><dd>{license.target}</dd>
                    <dt>Validade</dt><dd>{license.validFrom && license.validUntil ? `${license.validFrom} — ${license.validUntil}` : "—"}</dd>
                    {license.rejectionReason && <><dt>Motivo</dt><dd>{license.rejectionReason}</dd></>}
                  </dl>
                  <div className="license-card-actions">
                    {companyId ? (
                      <a className="button" href={`/licencas/${encodeURIComponent(license.id)}?companyId=${encodeURIComponent(companyId)}`}>Ver comprovativo</a>
                    ) : (
                      <a className="button" href={`/licencas/${encodeURIComponent(license.id)}`}>Ver comprovativo</a>
                    )}
                    {status === "Pending" && (
                      <div className="license-review-grid">
                        <ApproveLicenseForm action={approveLicenseAction} licenseId={license.id} companyId={companyId} version={license.version} />
                        <RejectLicenseForm action={rejectLicenseAction} licenseId={license.id} companyId={companyId} version={license.version} />
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
