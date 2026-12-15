import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { can, mustChooseTenant } from "@/core/identity/domain";
import { Permissions, roleLabel } from "@/core/security/access";
import { admissionsTrend, needingExam, percentOf, type StatisticsOverview } from "@/core/statistics/overview";
import { ColumnChart, Delta, EmptyChart, MeterList, RankedBars, StatTile, formatNumber, type BarDatum } from "@/ui/charts";
import {
  ActivityIcon,
  AlertIcon,
  BriefcaseIcon,
  BuildingIcon,
  CalendarIcon,
  HardHatIcon,
  InboxIcon,
  PlusIcon,
  ShieldIcon,
  UsersIcon,
} from "@/ui/icons";
import { DashCard } from "@/ui/dash-card";
import { ErrorState, PageHeader } from "@/ui/listing";
import { Notice } from "@/ui/notice";
import { checked, requireUser } from "../_lib/session";

export const metadata: Metadata = { title: "Painel" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

const luanda = "Africa/Luanda";
const monthShort = new Intl.DateTimeFormat("pt-PT", { month: "short", timeZone: "UTC" });
const monthLong = new Intl.DateTimeFormat("pt-PT", { month: "long", year: "numeric", timeZone: "UTC" });
const dayShort = new Intl.DateTimeFormat("pt-PT", { day: "2-digit", month: "2-digit", timeZone: "UTC" });
const dayLong = new Intl.DateTimeFormat("pt-PT", { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" });
const updatedFormat = new Intl.DateTimeFormat("pt-PT", { dateStyle: "short", timeStyle: "short", timeZone: luanda });

export default async function DashboardPage({ searchParams }: Props) {
  const [user, query] = await Promise.all([requireUser(), searchParams]);
  if (mustChooseTenant(user)) {
    redirect("/organizacao");
  }
  // Administrador só de plataforma (sem organização): o trabalho dele é criar e gerir as organizações.
  if (user.memberships.length === 0 && can(user, Permissions.PlatformTenantsManage)) {
    redirect("/plataforma");
  }

  const firstName = user.displayName.split(" ")[0];
  const actions = [
    can(user, Permissions.WorkersManage) && { href: "/trabalhadores/novo", label: "Trabalhador", primary: false },
    can(user, Permissions.MembersManage) && { href: "/membros/novo", label: "Membro", primary: false },
    can(user, Permissions.CompaniesManage) && { href: "/empresas/nova", label: "Empresa", primary: true },
  ].filter((action) => action !== false);

  const result = can(user, Permissions.CompaniesRead) ? await container().getStatistics().then(checked) : null;

  return (
    <>
      <PageHeader
        title={`Olá, ${firstName}`}
        description="Acompanhe a sua organização e resolva as pendências em poucos cliques."
        actions={
          actions.length > 0 && (
            <div className="dashboard-actions page-actions">
              {actions.map((action) => (
                <Link key={action.href} href={action.href} className={action.primary ? "button button-primary" : "button"}>
                  <PlusIcon />
                  {action.label}
                </Link>
              ))}
            </div>
          )
        }
      />
      <Notice
        query={query}
        messages={{ bemvindo: "Organização criada. Comece por registar uma empresa e definir quantos trabalhadores pode ter." }}
      />

      {result === null ? (
        <section className="panel">
          <h2 className="panel-title">Ainda sem módulos disponíveis</h2>
          <p className="muted">O seu papel ainda não dá acesso a módulos nesta fase. Os módulos de saúde ocupacional chegam nas próximas versões.</p>
        </section>
      ) : result.ok ? (
        <Statistics stats={result.value} canManageCompanies={can(user, Permissions.CompaniesManage)} />
      ) : (
        <ErrorState error={result.error} />
      )}
    </>
  );
}

function Statistics({ stats, canManageCompanies }: { readonly stats: StatisticsOverview; readonly canManageCompanies: boolean }) {
  const { companies, workers, members, errors } = stats;
  const trend = admissionsTrend(stats.admissions);
  const admissionsTotal = stats.admissions.reduce((sum, month) => sum + month.count, 0);
  const scope = stats.scoped ? " (nas suas empresas)" : "";

  const titles: BarDatum[] = [
    ...stats.jobTitles.top.map((title) => ({ name: title.name, value: title.count })),
    ...(stats.jobTitles.other > 0 ? [{ name: "Outras funções", value: stats.jobTitles.other, muted: true }] : []),
    ...(stats.jobTitles.unspecified > 0 ? [{ name: "Sem função", value: stats.jobTitles.unspecified, muted: true }] : []),
  ];

  const errorPeak = errors ? errors.daily.reduce((best, day, index, all) => (day.client + day.server > (all[best]?.client ?? 0) + (all[best]?.server ?? 0) ? index : best), 0) : 0;

  return (
    <>
      {companies.atLimit > 0 && (
        <div className="banner" role="status">
          <AlertIcon />
          <p>
            <strong>{companies.atLimit === 1 ? "1 empresa no limite" : `${formatNumber(companies.atLimit)} empresas no limite`}</strong>
            Já não podem admitir trabalhadores. {canManageCompanies ? "Aumente o limite ou desactive quem saiu." : "Fale com um administrador."}
          </p>
          <Link href="/empresas" className="button">
            Ver empresas
          </Link>
        </div>
      )}
      {stats.clinical && stats.clinical.surveillance.expired > 0 && (
        <div className="banner banner-danger" role="alert">
          <AlertIcon />
          <p>
            <strong>
              {stats.clinical.surveillance.expired === 1 ? "1 exame vencido" : `${formatNumber(stats.clinical.surveillance.expired)} exames vencidos`}
            </strong>
            Trabalhadores sem aptidão válida{scope}.
          </p>
          <Link href="/vigilancia?status=Expired" className="button">
            Ver vencidos
          </Link>
        </div>
      )}
      {stats.clinical && stats.clinical.surveillance.expiring > 0 && (
        <div className="banner" role="status">
          <CalendarIcon />
          <p>
            <strong>
              {stats.clinical.surveillance.expiring === 1 ? "1 exame prestes a vencer" : `${formatNumber(stats.clinical.surveillance.expiring)} exames prestes a vencer`}
            </strong>
            Vencem nos próximos 30 dias. Marque o periódico a tempo.
          </p>
          <Link href="/vigilancia?status=Expiring" className="button">
            Ver a vencer
          </Link>
        </div>
      )}
      {errors && errors.serverErrors > 0 && (
        <div className="banner banner-danger" role="status">
          <AlertIcon />
          <p>
            <strong>{errors.serverErrors === 1 ? "1 falha do sistema" : `${formatNumber(errors.serverErrors)} falhas do sistema`}</strong>
            Erros 5xx nos últimos 30 dias. Cada um tem uma referência para seguir no suporte.
          </p>
          <Link href="/suporte" className="button">
            Abrir suporte
          </Link>
        </div>
      )}

      <section className="stat-grid" aria-label="Indicadores">
        <StatTile
          label="Empresas activas"
          icon={<BuildingIcon />}
          value={companies.active}
          hint={`de ${formatNumber(companies.total)} registadas${scope}`}
          href="/empresas"
        />
        <StatTile
          label="Trabalhadores activos"
          icon={<HardHatIcon />}
          value={workers.active}
          hint={workers.inactive > 0 ? `${formatNumber(workers.inactive)} inactivos` : "Nenhum inactivo"}
          href="/trabalhadores"
        />
        <StatTile
          label="Admissões este mês"
          icon={<CalendarIcon />}
          value={trend.current}
          hint={<Delta value={trend.change} unit="" period="face ao mês anterior" />}
        />
        <StatTile
          label="Capacidade ocupada"
          icon={<ActivityIcon />}
          value={companies.withLimit > 0 ? `${percentOf(workers.limitedActive, workers.limitedCapacity)}%` : "—"}
          hint={
            companies.withLimit > 0
              ? `${formatNumber(workers.limitedActive)} de ${formatNumber(workers.limitedCapacity)} vagas`
              : "Nenhuma empresa com limite"
          }
        />
        {stats.clinical && (
          <>
            <StatTile
              label="Conformidade"
              icon={<ShieldIcon />}
              value={stats.clinical.surveillance.activeWorkers > 0 ? `${stats.clinical.surveillance.compliancePercent}%` : "—"}
              hint={`${formatNumber(needingExam(stats.clinical.surveillance))} em falta · ${formatNumber(stats.clinical.surveillance.approved)} aprovados, ${formatNumber(stats.clinical.surveillance.failed)} reprovados`}
              href="/vigilancia"
            />
            <StatTile
              label="Exames por marcar"
              icon={<InboxIcon />}
              value={stats.clinical.exams.requested}
              hint={`${formatNumber(stats.clinical.exams.scheduledNext7Days)} marcados para os próximos 7 dias`}
              href="/exames?status=Requested"
            />
          </>
        )}
        {members && (
          <StatTile
            label="Membros activos"
            icon={<UsersIcon />}
            value={members.active}
            hint={members.revoked > 0 ? `${formatNumber(members.revoked)} com acesso revogado` : "Nenhum acesso revogado"}
            href="/membros"
          />
        )}
      </section>

      <div className="dash-grid">
        <DashCard title="Admissões por mês" subtitle={`Trabalhadores registados nos últimos 12 meses: ${formatNumber(admissionsTotal)}`} link={{ href: "/trabalhadores?sort=-createdAt", label: "Ver todos" }}>
          {admissionsTotal === 0 ? (
            <EmptyChart icon={<InboxIcon />} title="Ainda sem admissões nos últimos 12 meses." />
          ) : (
            <ColumnChart
              title="Admissões por mês"
              unit="admissões"
              series={[{ name: "Admissões", tone: "series-1" }]}
              labelIndex={stats.admissions.length - 1}
              data={stats.admissions.map((month) => {
                const date = new Date(`${month.month}T00:00:00Z`);
                return {
                  key: month.month,
                  label: monthShort.format(date).replace(".", ""),
                  fullLabel: monthLong.format(date),
                  values: [month.count],
                };
              })}
            />
          )}
        </DashCard>

        <DashCard title="Ocupação das empresas" subtitle="Trabalhadores activos face ao limite de cada empresa" link={{ href: "/empresas", label: "Ver todas" }}>
          {stats.capacity.length === 0 ? (
            <EmptyChart icon={<InboxIcon />} title="Ainda não há empresas activas." />
          ) : (
            <MeterList
              title="Ocupação das empresas"
              unit="trabalhadores"
              data={stats.capacity.map((company) => ({
                key: company.id,
                name: company.name,
                href: `/empresas/${company.id}`,
                value: company.activeWorkers,
                limit: company.maxWorkers,
              }))}
            />
          )}
        </DashCard>

        <DashCard title="Funções dos trabalhadores" subtitle="Trabalhadores activos por função">
          {titles.length === 0 ? (
            <EmptyChart icon={<BriefcaseIcon />} title="Sem trabalhadores activos." />
          ) : (
            <RankedBars title="Funções dos trabalhadores" unit="trabalhadores" data={titles} />
          )}
        </DashCard>

        {members ? (
          <DashCard title="Membros por papel" subtitle="Quem tem acesso activo à organização" link={{ href: "/membros", label: "Ver membros" }}>
            <RankedBars
              title="Membros por papel"
              unit="membros"
              data={members.byRole.map((role) => ({ name: roleLabel(role.name), value: role.count }))}
            />
          </DashCard>
        ) : (
          <DashCard title="Membros por papel" subtitle="Quem tem acesso activo à organização">
            <EmptyChart icon={<ShieldIcon />} title="Só administradores e auditores vêem os membros." />
          </DashCard>
        )}

        {errors && (
          <>
            <DashCard
              title="Erros dos últimos 30 dias"
              subtitle={`${formatNumber(errors.total)} erros: ${formatNumber(errors.clientErrors)} de pedidos (4xx) e ${formatNumber(errors.serverErrors)} do sistema (5xx)`}
              link={{ href: "/suporte", label: "Ver erros" }}
            >
              {errors.total === 0 ? (
                <EmptyChart icon={<InboxIcon />} title="Nenhum erro nos últimos 30 dias." />
              ) : (
                <ColumnChart
                  title="Erros por dia"
                  unit="erros"
                  series={[
                    { name: "Pedido (4xx)", tone: "series-1" },
                    { name: "Sistema (5xx)", tone: "series-2" },
                  ]}
                  labelEvery={7}
                  labelIndex={errorPeak}
                  data={errors.daily.map((day) => {
                    const date = new Date(`${day.day}T00:00:00Z`);
                    return { key: day.day, label: dayShort.format(date), fullLabel: dayLong.format(date), values: [day.client, day.server] };
                  })}
                />
              )}
            </DashCard>

            <DashCard title="Códigos mais frequentes" subtitle="Nos últimos 30 dias; abra um para ver os pedidos">
              {errors.topCodes.length === 0 ? (
                <EmptyChart icon={<InboxIcon />} title="Sem erros para mostrar." />
              ) : (
                <ul className="code-list">
                  {errors.topCodes.map((code) => (
                    <li key={code.name}>
                      <Link href={`/suporte?q=${encodeURIComponent(code.name)}`}>{code.name}</Link>
                      <strong>{formatNumber(code.count)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </DashCard>
          </>
        )}
      </div>

      <p className="updated-at">
        <span className="status-dot">Actualizado às {updatedFormat.format(stats.generatedAt)}</span>
      </p>
    </>
  );
}
