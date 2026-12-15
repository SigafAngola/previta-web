import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "@/ui/brand";
import { PublicAside } from "../public-aside";
import { PublicThemeToggle } from "../public-theme-toggle";
import { ResetFlow } from "./reset-flow";

export const metadata: Metadata = { title: "Recuperar palavra-passe" };

export default function ResetPasswordPage() {
  const year = new Date().getFullYear();

  return (
    <div className="login">
      <PublicAside year={year} />

      <main className="login-main" id="conteudo">
        <PublicThemeToggle />
        <div className="login-panel">
          <Brand link={false} className="login-brand" />
          <h1>Recuperar palavra-passe</h1>
          <p className="login-subtitle">Enviamos um código para o email da sua conta.</p>
          <ResetFlow />
          <p className="login-switch">
            Lembrou-se? <Link href="/login">Iniciar sessão</Link>
          </p>
        </div>
        <p className="login-footer">© {year} PreVita · Um produto SIGAF</p>
      </main>
    </div>
  );
}
