import Link from "next/link";
import type { ReactNode } from "react";
import { activeMembership, can, type CurrentUser } from "@/core/identity/domain";
import { Permissions, roleLabel, type Permission } from "@/core/security/access";
import { Brand } from "./brand";
import { BookIcon, BuildingIcon, CalendarIcon, HardHatIcon, HomeIcon, InboxIcon, LifebuoyIcon, LogOutIcon, MoonIcon, SettingsIcon, ShieldIcon, SunIcon, UserIcon, UsersIcon, ChartIcon } from "./icons";
import { NavLink } from "./nav-link";
import { TopbarTitle } from "./topbar-title";

interface AppShellProps {
  readonly user: CurrentUser;
  /** Server Action de logout, passada pela camada app (a UI não conhece adaptadores). */
  readonly logoutAction: () => Promise<void>;
  /** Tema actual e Server Action que o muda (recebe o campo "theme"). */
  readonly theme: "light" | "dark";
  readonly themeAction: (form: FormData) => Promise<void>;
  readonly children: ReactNode;
}

interface NavItem {
  readonly href: string;
  readonly label: string;
  readonly icon: ReactNode;
  /** Permissão necessária; sem ela o item não aparece. Uma lista basta ter uma delas. */
  readonly permission?: Permission | readonly Permission[];
}

interface NavGroup {
  /** Título da secção; nulo para o grupo de topo (Painel). */
  readonly title: string | null;
  readonly items: readonly NavItem[];
}

/**
 * Menu por secções. Um grupo sem itens visíveis não aparece. Os módulos novos acrescentam itens ao seu grupo
 * (ex.: "Saúde ocupacional"), sem mexer no resto.
 */
export const NavGroups: readonly NavGroup[] = [
  { title: null, items: [{ href: "/", label: "Painel", icon: <HomeIcon /> }] },
  {
    title: "Gestão",
    items: [
      { href: "/empresas", label: "Empresas", icon: <BuildingIcon />, permission: Permissions.CompaniesRead },
      { href: "/trabalhadores", label: "Trabalhadores", icon: <HardHatIcon />, permission: Permissions.WorkersRead },
    ],
  },
  {
    title: "Saúde ocupacional",
    items: [
      { href: "/exames", label: "Exames", icon: <CalendarIcon />, permission: Permissions.ClinicalExamsRead },
      { href: "/vigilancia", label: "Vencidos e a vencer", icon: <ShieldIcon />, permission: Permissions.ClinicalExamsRead },
      { href: "/exames/catalogo", label: "Catálogo clínico", icon: <BookIcon />, permission: Permissions.ClinicalExamsRead },
      { href: "/corpo-clinico", label: "Corpo clínico", icon: <UsersIcon />, permission: Permissions.ClinicalStaffRead },
      { href: "/relatorios", label: "Relatórios", icon: <ChartIcon />, permission: Permissions.ClinicalExamsRead },
    ],
  },
  {
    title: "Administração",
    items: [
      { href: "/membros", label: "Membros", icon: <UsersIcon />, permission: Permissions.MembersRead },
      { href: "/licencas", label: "Licenças", icon: <ShieldIcon />, permission: Permissions.OrganizationManage },
      { href: "/organizacao", label: "Organização", icon: <SettingsIcon />, permission: Permissions.OrganizationManage },
      { href: "/suporte", label: "Referências de erro", icon: <LifebuoyIcon />, permission: Permissions.SupportRead },
    ],
  },
  {
    title: "Ajuda",
    items: [
      {
        href: "/pedidos",
        label: "Pedidos de suporte",
        icon: <InboxIcon />,
        permission: [Permissions.SupportTicketsCreate, Permissions.SupportTicketsManage, Permissions.SupportTicketsManageAll],
      },
    ],
  },
  {
    title: "Plataforma PREVITA",
    items: [
      { href: "/plataforma", label: "Organizações", icon: <BuildingIcon />, permission: Permissions.PlatformTenantsManage },
      { href: "/plataforma/precos", label: "Tabela de preços", icon: <ShieldIcon />, permission: Permissions.PlatformBillingManage },
    ],
  },
  { title: "Conta", items: [{ href: "/conta", label: "A minha conta", icon: <UserIcon /> }] },
];

function allowed(user: CurrentUser, permission: NavItem["permission"]): boolean {
  if (!permission) return true;
  return typeof permission === "string" ? can(user, permission) : permission.some((p) => can(user, p));
}

/**
 * Estrutura da área autenticada: menu lateral escuro com secções, cabeçalho em cartão com a organização e o
 * utilizador, área de trabalho clara e rodapé. A navegação só mostra o que as permissões permitem.
 */
export function AppShell({ user, logoutAction, theme, themeAction, children }: AppShellProps) {
  const membership = activeMembership(user);
  const groups = NavGroups.map((group) => ({
    ...group,
    items: group.items.filter((item) => allowed(user, item.permission)),
  })).filter((group) => group.items.length > 0);
  const nextTheme = theme === "dark" ? "light" : "dark";
  const places = groups.flatMap((group) => group.items.map((item) => ({ href: item.href, label: item.label, section: group.title })));

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Brand tone="on-dark" short />
        </div>
        <nav className="sidebar-nav" aria-label="Principal">
          {groups.map((group) => (
            <div key={group.title ?? "topo"} className="nav-group">
              {group.title && <p className="nav-heading">{group.title}</p>}
              <ul>
                {group.items.map((item) => (
                  <li key={item.href}>
                    <NavLink href={item.href}>
                      {item.icon}
                      <span className="nav-label">{item.label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <form action={themeAction} className="sidebar-footer">
          <input type="hidden" name="theme" value={nextTheme} />
          <button type="submit" className="sidebar-button">
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            <span className="nav-label">{theme === "dark" ? "Modo claro" : "Modo escuro"}</span>
          </button>
        </form>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <TopbarTitle places={places} />
          <div className="topbar-end">
            {membership && (
              <div className="topbar-org">
                <span className="org-mark" aria-hidden="true">
                  {initials(membership.tenantName).charAt(0)}
                </span>
                <span className="topbar-org-text">
                  <strong title={membership.tenantName}>{membership.tenantName}</strong>
                  <span className="topbar-org-meta">
                    {membership.roles.map((role) => (
                      <span key={role} className="role-pill">
                        {roleLabel(role)}
                      </span>
                    ))}
                    {user.memberships.length > 1 && (
                      <Link href="/organizacao" className="topbar-switch">
                        Mudar
                      </Link>
                    )}
                  </span>
                </span>
              </div>
            )}
            <div className="topbar-user">
              <span className="avatar" aria-hidden="true">
                {initials(user.displayName)}
              </span>
              <span className="topbar-identity">
                <strong>{user.displayName}</strong>
                <span className="muted">{user.email}</span>
              </span>
              <form action={logoutAction}>
                <button type="submit" className="button button-quiet">
                  <LogOutIcon />
                  Sair
                </button>
              </form>
            </div>
          </div>
        </header>
        <main className="main" id="conteudo">
          <div className="content">{children}</div>
        </main>
        <footer className="site-footer">
          <nav className="site-footer-links" aria-label="Rodapé">
            <Link href="/conta">A minha conta</Link>
            {can(user, Permissions.SupportRead) && <Link href="/suporte">Centro de suporte</Link>}
          </nav>
          <p className="site-footer-meta">
            © {new Date().getFullYear()} <strong>PreVita</strong> · Saúde ocupacional <span aria-hidden="true">·</span> Angola · PT-AO
          </p>
        </footer>
      </div>
    </div>
  );
}

/** Iniciais do primeiro e do último nome, para o avatar. */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  const first = parts[0]?.charAt(0) ?? "";
  const last = parts.length > 1 ? (parts.at(-1)?.charAt(0) ?? "") : "";
  return (first + last).toUpperCase();
}
