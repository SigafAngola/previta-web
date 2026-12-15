import type { Metadata } from "next";
import Link from "next/link";
import { loadConfig } from "@/composition/config";
import { Brand } from "@/ui/brand";
import { safeNextPath } from "../../_lib/session";
import { PublicAside } from "../public-aside";
import { PublicThemeToggle } from "../public-theme-toggle";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const next = safeNextPath(typeof params.next === "string" ? params.next : null);
  const ended = params.sessao === "terminada";
  const passwordChanged = params.password === "alterada";
  const year = new Date().getFullYear();

  return (
    <div className="login">
      <PublicAside year={year} />

      <main className="login-main" id="conteudo">
        <PublicThemeToggle />
        <div className="login-panel">
          <Brand link={false} className="login-brand" />
          <h1>Iniciar sessão</h1>
          <p className="login-subtitle">Use o email e a palavra-passe da sua conta PreVita.</p>
          {ended && (
            <div className="alert alert-info" role="status">
              <p>A sessão terminou. Entre novamente.</p>
            </div>
          )}
          {passwordChanged && (
            <div className="alert alert-info" role="status">
              <p>Palavra-passe alterada. Entre com a nova palavra-passe.</p>
            </div>
          )}
          <LoginForm next={next} />
          <p className="login-switch">
            <Link href="/recuperar-password">Esqueceu-se da palavra-passe?</Link>
          </p>
          {loadConfig().publicRegistration && (
            <p className="login-switch">
              Ainda não usa o PreVita? <Link href="/registar">Criar organização</Link>
            </p>
          )}
        </div>
        <p className="login-footer">© {year} PreVita · Um produto SIGAF</p>
      </main>
    </div>
  );
}
