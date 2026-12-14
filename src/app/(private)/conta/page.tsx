import type { Metadata } from "next";
import { container } from "@/composition/container";
import { roleLabel } from "@/core/security/access";
import { DateTime, ErrorState, PageHeader } from "@/ui/listing";
import { Notice } from "@/ui/notice";
import { logoutEverywhereAction, revokeSessionAction } from "../../actions";
import { checked, requireUser } from "../../_lib/session";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "A minha conta" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AccountPage({ searchParams }: Props) {
  const [user, sessions, query] = await Promise.all([requireUser(), container().listSessions().then(checked), searchParams]);

  return (
    <>
      <PageHeader title="A minha conta" />
      <Notice query={query} messages={{ password: "Palavra-passe alterada. As outras sessões foram terminadas." }} />

      <section className="card">
        <h2>Perfil</h2>
        <dl className="details">
          <dt>Nome</dt>
          <dd>{user.displayName}</dd>
          <dt>Email</dt>
          <dd>{user.email}</dd>
          <dt>Organizações</dt>
          <dd>
            {user.memberships.length === 0
              ? "Nenhuma"
              : user.memberships.map((m) => `${m.tenantName} (${m.roles.map(roleLabel).join(", ")})`).join(", ")}
          </dd>
        </dl>
      </section>

      <section className="card">
        <h2>Palavra-passe</h2>
        <p className="muted">Ao mudar, as sessões noutros dispositivos terminam; esta continua aberta.</p>
        <PasswordForm />
      </section>

      <section className="card">
        <div className="page-header">
          <div>
            <h2>Sessões activas</h2>
            <p className="muted">Dispositivos com sessão iniciada. Termine as que não reconhece.</p>
          </div>
          <form action={logoutEverywhereAction}>
            <button type="submit" className="button button-danger">
              Terminar todas as sessões
            </button>
          </form>
        </div>

        {!sessions.ok ? (
          <ErrorState error={sessions.error} />
        ) : (
          <div className="table-wrap">
            <table>
              <caption className="visually-hidden">Sessões activas</caption>
              <thead>
                <tr>
                  <th scope="col">Dispositivo</th>
                  <th scope="col">Início</th>
                  <th scope="col">Última utilização</th>
                  <th scope="col">
                    <span className="visually-hidden">Acções</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sessions.value.map((session) => (
                  <tr key={session.id}>
                    <td>
                      {session.userAgent ?? "Desconhecido"}
                      {session.current && <span className="badge badge-success session-current">Esta sessão</span>}
                    </td>
                    <td>
                      <DateTime value={session.startedAt} />
                    </td>
                    <td>
                      <DateTime value={session.lastUsedAt} />
                    </td>
                    <td>
                      {!session.current && (
                        <form action={revokeSessionAction}>
                          <input type="hidden" name="sessionId" value={session.id} />
                          <button type="submit" className="button button-danger">
                            Terminar
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
