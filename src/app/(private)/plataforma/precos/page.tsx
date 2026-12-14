import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { container } from "@/composition/container";
import { can } from "@/core/identity/domain";
import { Permissions } from "@/core/security/access";
import { pageQueryFrom } from "@/core/shared/paging";
import { DateTime, EmptyState, ErrorState, PageHeader, Pagination } from "@/ui/listing";
import { Notice } from "@/ui/notice";
import { checked, requireUser } from "../../../_lib/session";
import { PriceForm } from "./price-form";

export const metadata: Metadata = { title: "Tabela de preços" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function PricesPage({ searchParams }: Props) {
  const [user, params] = await Promise.all([requireUser(), searchParams]);
  if (!can(user, Permissions.PlatformBillingManage)) {
    redirect("/");
  }

  const query = pageQueryFrom(params, []);
  const result = checked(await container().listPrices(query));

  return (
    <>
      <PageHeader
        title="Tabela de preços"
        description="Adesão anual e valor anual por colaborador. Cada empresa registada recebe a adesão com os preços em vigor; as adesões já emitidas não mudam."
      />
      <Notice query={params} messages={{ definida: "Nova tabela de preços em vigor." }} />

      <section className="card">
        <h2>Nova tabela</h2>
        <PriceForm />
      </section>

      <section className="card">
        <h2>Histórico</h2>
        {!result.ok ? (
          <ErrorState error={result.error} />
        ) : result.value.items.length === 0 ? (
          <EmptyState title="Ainda não há tabela de preços">Sem tabela de preços, as organizações não conseguem registar empresas.</EmptyState>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Em vigor desde</th>
                    <th>Adesão anual</th>
                    <th>Por colaborador</th>
                    <th>Notas</th>
                  </tr>
                </thead>
                <tbody>
                  {result.value.items.map((price, index) => (
                    <tr key={price.id}>
                      <td>
                        <DateTime value={price.effectiveFrom} />
                        {index === 0 && result.value.page === 1 && <span className="muted"> (actual)</span>}
                      </td>
                      <td>{money(price.annualAdhesionFee, price.currency)}</td>
                      <td>{money(price.pricePerEmployee, price.currency)}</td>
                      <td>{price.notes || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={result.value} basePath="/plataforma/precos" params={{ page: query.page > 1 ? String(query.page) : undefined }} />
          </>
        )}
      </section>
    </>
  );
}

function money(value: number, currency: string): string {
  return new Intl.NumberFormat("pt-AO", { style: "currency", currency: currency || "AOA" }).format(value);
}
