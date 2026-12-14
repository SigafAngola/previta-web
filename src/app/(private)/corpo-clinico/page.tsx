import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { ClinicalRoleLabels, ClinicalStaffRoles, ClinicalStaffSortFields, ClinicalStaffStatuses } from "@/core/clinical/staff";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { filterFrom, pageQueryFrom } from "@/core/shared/paging";
import { ArrowRightIcon, PlusIcon } from "@/ui/icons";
import { EmptyState, ErrorState, FilterBar, PageHeader, Pagination, SelectFilter, SortHeader, StatusBadge, StatusTabs } from "@/ui/listing";
import { Notice } from "@/ui/notice";
import { checked, requireUser } from "../../_lib/session";

export const metadata: Metadata = { title: "Corpo clínico" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

const basePath = "/corpo-clinico";
const registeredOptions = ["true", "false"] as const;

export default async function ClinicalStaffPage({ searchParams }: Props) {
  const [user, raw] = await Promise.all([requireUser(), searchParams]);
  if (!can(user, Permissions.ClinicalStaffRead)) {
    redirect("/");
  }

  const role = filterFrom(raw, "role", ClinicalStaffRoles);
  const status = filterFrom(raw, "status", ClinicalStaffStatuses);
  const registered = filterFrom(raw, "registered", registeredOptions);
  const query = {
    ...pageQueryFrom(raw, ClinicalStaffSortFields),
    role,
    status,
    registered: registered === undefined ? undefined : registered === "true",
  };
  const params = { q: query.q, role, status, registered, sort: query.sort, page: query.page > 1 ? String(query.page) : undefined };
  const [result, pending] = await Promise.all([
    container().listClinicalStaff(query),
    can(user, Permissions.ClinicalStaffManage) ? container().listClinicalStaff({ page: 1, pageSize: 1, registered: false }) : null,
  ]);
  const page = checked(result);
  const unregistered = pending?.ok ? pending.value.totalCount : 0;

  return (
    <>
      <PageHeader
        title="Corpo clínico"
        description="Médicos, enfermeiros e técnicos de laboratório da organização. Todos pedem, agendam e realizam exames; só o médico emite a ficha de aptidão."
        actions={
          can(user, Permissions.ClinicalStaffManage) && (
            <Link href="/corpo-clinico/novo" className="button button-primary">
              <PlusIcon />
              Registar profissional
            </Link>
          )
        }
      />
      <Notice query={raw} messages={{ registado: "Profissional registado. Recebeu um email de boas-vindas." }} />

      {unregistered > 0 && registered !== "false" && (
        <div className="banner" role="status">
          <p>
            <strong>{unregistered === 1 ? "1 profissional sem cédula registada" : `${unregistered} profissionais sem cédula registada`}</strong>
            Foram adicionados em Membros. Registe a cédula de cada um.
          </p>
          <Link href={`${basePath}?registered=false`} className="button">
            Ver
          </Link>
        </div>
      )}

      <StatusTabs
        label="Função"
        basePath={basePath}
        params={params}
        name="role"
        value={role}
        allLabel="Todos"
        options={ClinicalStaffRoles.map((r) => ({ value: r, label: ClinicalRoleLabels[r] }))}
      />

      <section className="panel">
        <FilterBar basePath={basePath} q={query.q} searchLabel="Pesquisar nome, email ou cédula">
          <SelectFilter name="registered" label="Cédula" value={registered} options={[{ value: "true", label: "Registada" }, { value: "false", label: "Em falta" }]} />
          <SelectFilter name="status" label="Estado" value={status} options={[{ value: "Active", label: "Activos" }, { value: "Revoked", label: "Revogados" }]} />
          {role && <input type="hidden" name="role" value={role} />}
          {query.sort && <input type="hidden" name="sort" value={query.sort} />}
        </FilterBar>

        {!page.ok ? (
          <ErrorState error={page.error} />
        ) : page.value.items.length === 0 ? (
          <EmptyState title="Nenhum profissional corresponde aos filtros." />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <caption className="visually-hidden">Corpo clínico</caption>
                <thead>
                  <tr>
                    <SortHeader label="Nome" field="displayName" basePath={basePath} params={params} />
                    <th scope="col">Função</th>
                    <th scope="col">Cédula</th>
                    <th scope="col">Especialidade</th>
                    <th scope="col">Contacto</th>
                    <SortHeader label="Exames concluídos" field="examsCompleted" basePath={basePath} params={params} />
                    <th scope="col">Estado</th>
                    <th scope="col" className="cell-actions">Opções</th>
                  </tr>
                </thead>
                <tbody>
                  {page.value.items.map((p) => (
                    <tr key={p.membershipId}>
                      <td>
                        <Link href={`${basePath}/${p.userId}`} className="cell-title">{p.displayName}</Link>
                        <span className="cell-sub">{p.email}</span>
                      </td>
                      <td>{ClinicalRoleLabels[p.role]}</td>
                      <td>{p.licenseNumber ?? <span className="badge badge-warning">Em falta</span>}</td>
                      <td>{p.specialty ?? "—"}</td>
                      <td>{p.phone ?? "—"}</td>
                      <td>{p.role === "OCCUPATIONAL_DOCTOR" ? p.examsCompleted : "—"}</td>
                      <td><StatusBadge status={p.status} /></td>
                      <td className="cell-actions">
                        <Link href={`${basePath}/${p.userId}`} className="icon-button" aria-label={`Abrir ${p.displayName}`} title="Abrir">
                          <ArrowRightIcon />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page.value} basePath={basePath} params={params} />
          </>
        )}
      </section>
    </>
  );
}
