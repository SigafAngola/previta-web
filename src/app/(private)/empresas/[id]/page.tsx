import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { container } from "@/composition/container";
import { can } from "@/core/identity/domain";
import { CompanyNameMaxLength, freeWorkerSlots } from "@/core/organization/company";
import { Permissions } from "@/core/security/access";
import { ActionForm } from "@/ui/action-form";
import { DateTime, ErrorState, PageHeader, StatusBadge } from "@/ui/listing";
import { NameForm } from "@/ui/name-form";
import { Notice } from "@/ui/notice";
import { WorkerLimitForm } from "@/ui/worker-limit-form";
import { checked, requireUser } from "../../../_lib/session";
import { renameCompanyAction, setCompanyActiveAction, setWorkerLimitAction } from "./actions";

export const metadata: Metadata = { title: "Empresa" };

type Props = {
  readonly params: Promise<{ id: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function CompanyPage({ params, searchParams }: Props) {
  const [user, { id }, query] = await Promise.all([requireUser(), params, searchParams]);
  const result = checked(await container().getCompany(id));

  if (!result.ok) {
    // 404 também para empresas de outro tenant ou fora do âmbito: a API não revela que existem.
    if (result.error.status === 404 || result.error.status === 400) {
      notFound();
    }
    return <ErrorState error={result.error} />;
  }

  const company = result.value;
  const inactive = company.status === "Inactive";
  // A adesão (valores e cobranças) só é visível para quem gere empresas; os outros não a pedem.
  const subscription = can(user, Permissions.CompaniesManage) ? await container().getCompanySubscription(company.id) : null;
  return (
    <>
      <PageHeader title={company.name} description="Empresa cliente" actions={<Link href="/empresas" className="button">Voltar</Link>} />
      <Notice
        query={query}
        messages={{
          criada: "Empresa registada.",
          alterada: "Nome guardado.",
          desactivada: "Empresa desactivada.",
          reactivada: "Empresa reactivada.",
          limite: "Limite de trabalhadores guardado.",
        }}
      />
      <section className="card">
        {company.hasLogo && (
          // eslint-disable-next-line @next/next/no-img-element -- servido pela rota autenticada /empresas/[id]/logo
          <img src={`/empresas/${company.id}/logo`} alt={`Logótipo de ${company.name}`} className="company-logo" width={96} height={96} />
        )}
        <dl className="details">
          <dt>NIF</dt>
          <dd className="mono">{company.taxNumber}</dd>
          {company.email && (
            <>
              <dt>Email</dt>
              <dd>{company.email}</dd>
            </>
          )}
          {company.phone && (
            <>
              <dt>Telefone</dt>
              <dd>{company.phone}</dd>
            </>
          )}
          {company.address && (
            <>
              <dt>Morada</dt>
              <dd>{company.address}</dd>
            </>
          )}
          {company.contactName && (
            <>
              <dt>Responsável</dt>
              <dd>{company.contactName}</dd>
            </>
          )}
          <dt>Colaboradores contratados</dt>
          <dd>{company.employeeLimit === null ? "Sem adesão" : company.employeeLimit.toLocaleString("pt-PT")}</dd>
          <dt>Estado</dt>
          <dd>
            <StatusBadge status={company.status} />
          </dd>
          <dt>Registada em</dt>
          <dd>
            <DateTime value={company.createdAt} />
          </dd>
          <dt>Identificador</dt>
          <dd className="mono">{company.id}</dd>
        </dl>
      </section>

      <section className="card">
        <div className="card-heading">
          <h2>Trabalhadores</h2>
          {can(user, Permissions.WorkersRead) && (
            <Link href={`/trabalhadores?companyId=${company.id}`} className="button">
              Ver trabalhadores
            </Link>
          )}
        </div>
        <WorkerUsage maxWorkers={company.maxWorkers} activeWorkers={company.activeWorkers} />
        {can(user, Permissions.CompanyLimitsManage) ? (
          <WorkerLimitForm
            action={setWorkerLimitAction}
            companyId={company.id}
            version={company.version}
            maxWorkers={company.maxWorkers}
            activeWorkers={company.activeWorkers}
          />
        ) : (
          <p className="muted">O limite é definido pelo administrador da organização.</p>
        )}
      </section>

      {subscription?.ok && (
        <section className="card">
          <h2>Adesão anual</h2>
          <dl className="details">
            <dt>Período</dt>
            <dd>
              {formatDay(subscription.value.periodStart)} a {formatDay(subscription.value.periodEnd)}
            </dd>
            <dt>Colaboradores</dt>
            <dd>
              {subscription.value.employeeLimit.toLocaleString("pt-PT")}
              {subscription.value.employeeLimit !== subscription.value.baseEmployeeLimit &&
                ` (${subscription.value.baseEmployeeLimit.toLocaleString("pt-PT")} contratados + acréscimos)`}
            </dd>
            <dt>Adesão</dt>
            <dd>{money(subscription.value.annualAdhesionFee, subscription.value.currency)}</dd>
            <dt>Valor por colaborador</dt>
            <dd>{money(subscription.value.pricePerEmployee, subscription.value.currency)}</dd>
            <dt>Total</dt>
            <dd>{money(subscription.value.totalAmount, subscription.value.currency)}</dd>
            <dt>Em dívida</dt>
            <dd>{money(subscription.value.outstandingAmount, subscription.value.currency)}</dd>
          </dl>
          <p className="muted">Para aumentar o número de colaboradores, contacte a equipa PREVITA.</p>
        </section>
      )}

      {can(user, Permissions.OrganizationManage) && (
        <section className="card">
          <div className="card-heading">
            <h2>Licença da empresa</h2>
            <Link href={`/licencas?companyId=${company.id}`} className="button">Gerir licença</Link>
          </div>
        </section>
      )}

      {can(user, Permissions.CompaniesManage) && (
        <>
          <section className="card">
            <h2>Nome</h2>
            <p className="muted">O NIF identifica a empresa e não muda.</p>
            <NameForm action={renameCompanyAction} name={company.name} maxLength={CompanyNameMaxLength} hidden={{ companyId: company.id, version: String(company.version) }} />
          </section>

          <section className="card">
            <h2>{inactive ? "Reactivar" : "Desactivar"}</h2>
            <p className="muted">
              {inactive
                ? "A empresa está inactiva. Reactive-a para voltar a registar operações."
                : "Desactive quando a empresa deixar de ser cliente. Nada é apagado: o histórico mantém-se."}
            </p>
            <ActionForm
              action={setCompanyActiveAction}
              hidden={{ companyId: company.id, version: String(company.version), active: String(inactive) }}
              label={inactive ? "Reactivar empresa" : "Desactivar empresa"}
              pendingLabel={inactive ? "A reactivar…" : "A desactivar…"}
              tone={inactive ? "primary" : "danger"}
              confirm={inactive ? undefined : `Desactivar ${company.name}?`}
            />
          </section>
        </>
      )}
    </>
  );
}

/** Activos face ao limite, com a barra do painel. */
function WorkerUsage({ maxWorkers, activeWorkers }: { readonly maxWorkers: number | null; readonly activeWorkers: number }) {
  const free = freeWorkerSlots({ maxWorkers, activeWorkers });
  const summary =
    maxWorkers === null
      ? `${activeWorkers} activos · sem limite`
      : `${activeWorkers} de ${maxWorkers} activos · ${free === 0 ? "sem vagas" : free === 1 ? "1 vaga" : `${free} vagas`}`;
  const percent = maxWorkers ? Math.min(Math.round((activeWorkers / maxWorkers) * 100), 100) : 0;

  return (
    <div className="usage">
      <p className="usage-figure">{summary}</p>
      {maxWorkers !== null && (
        <span className={`meter ${free === 0 ? "meter-full" : "meter-teal"}`} role="img" aria-label={summary}>
          <span style={{ width: `${percent}%` }} />
        </span>
      )}
    </div>
  );
}

function money(value: number, currency: string): string {
  return new Intl.NumberFormat("pt-AO", { style: "currency", currency: currency || "AOA" }).format(value);
}

/** Datas da adesão chegam como "aaaa-mm-dd" (DateOnly): mostradas sem conversão de fuso. */
function formatDay(value: string): string {
  const [year, month, day] = value.split("-");
  return day && month && year ? `${day}/${month}/${year}` : value;
}
