import type { Metadata } from "next";
import { Brand } from "@/ui/brand";
import { safeNextPath } from "../../_lib/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

type Props = { readonly searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const next = safeNextPath(typeof params.next === "string" ? params.next : null);
  const ended = params.sessao === "terminada";

  return (
    <main className="auth-layout">
      <div className="auth-card">
        <Brand />
        <h1>Entrar</h1>
        <p className="muted">Use o email e a password da sua conta PREVITA.</p>
        {ended && (
          <div className="alert alert-info" role="status">
            <p>A sessão terminou. Entre novamente.</p>
          </div>
        )}
        <LoginForm next={next} />
        <p className="auth-footer">PREVITA · SIGAF</p>
      </div>
    </main>
  );
}
