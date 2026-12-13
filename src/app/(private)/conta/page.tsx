import type { Metadata } from "next";
import { container } from "@/composition/container";
import { roleLabel } from "@/core/security/access";
import { DateTime, ErrorState, PageHeader } from "@/ui/listing";
import { logoutEverywhereAction, revokeSessionAction } from "../../actions";
import { checked, requireUser } from "../../_lib/session";

export const metadata: Metadata = { title: "A minha conta" };

export default async function AccountPage() {
  const [user, sessions] = await Promise.all([requireUser(), container().listSessions().then(checked)]);

  return (
    <>
      <PageHeader title="A minha conta" />

      <section className="card">
        <h2>Perfil</h2>
        <dl className="details">
          <dt>Nome</dt>
          <dd>{user.displayName}</dd>
          <dt>Email</dt>
          <dd>{user.email}</dd>
          {user.platformRole && (
            <>
              <dt>Papel na plataforma</dt>
              <dd>{roleLabel(user.platformRole)}</dd>
            </>
          )}
          <dt>Organizações</dt>
          <dd>{user.memberships.length}</dd>
        </dl>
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
                      {session.current && <span className="badge badge-success"> Esta sessão</span>}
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
