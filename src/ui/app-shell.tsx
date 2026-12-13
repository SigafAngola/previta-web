import Link from "next/link";
import type { ReactNode } from "react";
import { activeMembership, can, type CurrentUser } from "@/core/identity/domain";
import { Permissions, roleLabel } from "@/core/security/access";
import { Brand } from "./brand";
import { NavLink } from "./nav-link";

interface AppShellProps {
  readonly user: CurrentUser;
  /** Server Action de logout, passada pela camada app (a UI não conhece adaptadores). */
  readonly logoutAction: () => Promise<void>;
  readonly children: ReactNode;
}

/** Estrutura da área autenticada. A navegação só mostra o que as permissões do utilizador permitem. */
export function AppShell({ user, logoutAction, children }: AppShellProps) {
  const membership = activeMembership(user);
  const items = [
    { href: "/", label: "Painel", visible: true },
    { href: "/empresas", label: "Empresas", visible: can(user, Permissions.CompaniesRead) },
    { href: "/membros", label: "Membros", visible: can(user, Permissions.MembersRead) },
    { href: "/plataforma", label: "Plataforma", visible: can(user, Permissions.PlatformTenantsManage) },
    { href: "/conta", label: "A minha conta", visible: true },
  ];

  return (
    <div className="shell">
      <aside className="sidebar">
        <Brand />
        <nav className="nav" aria-label="Principal">
          {items
            .filter((item) => item.visible)
            .map((item) => (
              <NavLink key={item.href} href={item.href}>
                {item.label}
              </NavLink>
            ))}
        </nav>
        <div className="sidebar-footer">
          {user.memberships.length > 0 && (
            <div className="tenant-card">
              <span className="muted">Organização</span>
              <strong className="mono">{membership ? shortId(membership.tenantId) : "Nenhuma escolhida"}</strong>
              {membership && <span className="muted">{membership.roles.map(roleLabel).join(", ")}</span>}
              {user.memberships.length > 1 && (
                <div>
                  <Link href="/organizacao">Mudar de organização</Link>
                </div>
              )}
            </div>
          )}
          <div className="user-card">
            <strong>{user.displayName}</strong>
            <span className="muted">{user.email}</span>
            {user.platformRole && <span className="muted">{roleLabel(user.platformRole)}</span>}
            <form action={logoutAction}>
              <button type="submit" className="button-link button">
                Terminar sessão
              </button>
            </form>
          </div>
        </div>
      </aside>
      <main className="main" id="conteudo">
        <div className="content">{children}</div>
      </main>
    </div>
  );
}

/** A API ainda não devolve o nome da organização em /auth/me: mostra-se o início do identificador. */
export function shortId(id: string): string {
  return id.slice(0, 8);
}
