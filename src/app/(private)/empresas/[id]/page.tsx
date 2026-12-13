import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { container } from "@/composition/container";
import { DateTime, ErrorState, PageHeader, StatusBadge } from "@/ui/listing";
import { checked } from "../../../_lib/session";

export const metadata: Metadata = { title: "Empresa" };

type Props = {
  readonly params: Promise<{ id: string }>;
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function CompanyPage({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const result = checked(await container().getCompany(id));

  if (!result.ok) {
    // 404 também para empresas de outro tenant ou fora do âmbito: a API não revela que existem.
    if (result.error.status === 404 || result.error.status === 400) {
      notFound();
    }
    return <ErrorState error={result.error} />;
  }

  const company = result.value;
  return (
    <>
      <PageHeader title={company.name} description="Empresa cliente" actions={<Link href="/empresas" className="button">Voltar</Link>} />
      {query.criada && (
        <div className="alert alert-success" role="status">
          <p>Empresa registada.</p>
        </div>
      )}
      <section className="card">
        <dl className="details">
          <dt>NIF</dt>
          <dd className="mono">{company.taxNumber}</dd>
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
    </>
  );
}
