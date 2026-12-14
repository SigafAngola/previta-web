import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { ExamTypeCategoryLabels } from "@/core/clinical/exam-type";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { pageQueryFrom } from "@/core/shared/paging";
import { ActionForm } from "@/ui/action-form";
import { CreateExamTypeForm } from "@/ui/exam-type-form";
import { DateTime, EmptyState, ErrorState, FilterBar, PageHeader, Pagination, SortHeader, StatusBadge } from "@/ui/listing";
import { Notice } from "@/ui/notice";
import { checked, requireUser } from "../../../_lib/session";
import { createExamTypeAction, loadDefaultExamTypesAction, setExamTypeActiveAction } from "./actions";

export const metadata: Metadata = { title: "Catálogo de exames" };
type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ExamCatalogPage({ searchParams }: Props) {
  const [user, raw] = await Promise.all([requireUser(), searchParams]);
  if (!can(user, Permissions.ClinicalCatalogManage) && !can(user, Permissions.ClinicalExamsRead)) redirect("/");
  const query = pageQueryFrom(raw, ["name", "category", "createdAt"] as const);
  const params = { q: query.q, sort: query.sort, page: query.page > 1 ? String(query.page) : undefined };
  const result = checked(await container().listExamTypes(query));
  const canManage = can(user, Permissions.ClinicalCatalogManage);

  return (
    <>
      <PageHeader title="Catálogo de exames" description="Exames complementares disponíveis na medicina do trabalho." actions={<Link href="/exames" className="button">Voltar</Link>} />
      <Notice query={raw} messages={{ criado: "Exame acrescentado ao catálogo.", activado: "Exame activado.", desactivado: "Exame desactivado." }} />
      {canManage && (
        <section className="card">
          <h2>Adicionar exame</h2>
          <CreateExamTypeForm action={createExamTypeAction} />
          <div style={{ marginTop: "0.75rem" }}>
            <ActionForm action={loadDefaultExamTypesAction} hidden={{}} label="Carregar exames padrão" pendingLabel="A carregar…" />
          </div>
        </section>
      )}
      <section className="panel">
        <FilterBar basePath="/exames/catalogo" q={query.q} searchLabel="Pesquisar exame">
          {query.sort && <input type="hidden" name="sort" value={query.sort} />}
        </FilterBar>
        {!result.ok ? <ErrorState error={result.error} /> : result.value.items.length === 0 ? <EmptyState title="Nenhum exame no catálogo." /> : (
          <>
            <div className="table-wrap">
              <table>
                <thead><tr><SortHeader label="Nome" field="name" basePath="/exames/catalogo" params={params} /><SortHeader label="Categoria" field="category" basePath="/exames/catalogo" params={params} /><th>Estado</th><SortHeader label="Criado em" field="createdAt" basePath="/exames/catalogo" params={params} />{canManage && <th>Ações</th>}</tr></thead>
                <tbody>
                  {result.value.items.map((examType) => (
                    <tr key={examType.id}>
                      <td><strong>{examType.name}</strong></td>
                      <td>{ExamTypeCategoryLabels[examType.category]}</td>
                      <td><StatusBadge status={examType.status} /></td>
                      <td><DateTime value={examType.createdAt} /></td>
                      {canManage && (
                        <td>
                          <ActionForm
                            action={setExamTypeActiveAction}
                            hidden={{ examTypeId: examType.id, version: String(examType.version), active: String(examType.status === "Inactive") }}
                            label={examType.status === "Inactive" ? "Activar" : "Desactivar"}
                            pendingLabel="A guardar…"
                            tone={examType.status === "Inactive" ? "primary" : "danger"}
                          />
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={result.value} basePath="/exames/catalogo" params={params} />
          </>
        )}
      </section>
    </>
  );
}
