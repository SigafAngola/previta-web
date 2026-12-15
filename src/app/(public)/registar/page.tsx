import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { loadConfig } from "@/composition/config";
import { Brand } from "@/ui/brand";
import { PublicAside } from "../public-aside";
import { PublicThemeToggle } from "../public-theme-toggle";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Criar organização" };

export default async function RegisterPage() {
  // Lida em cada pedido (não no build), para a mesma imagem servir com o registo ligado ou desligado.
  await connection();
  // Registo público desligado (por omissão): a página não existe, como a rota na API.
  if (!loadConfig().publicRegistration) {
    notFound();
  }

  const year = new Date().getFullYear();

  return (
    <div className="login">
      <PublicAside year={year} />

      <main className="login-main" id="conteudo">
        <PublicThemeToggle />
        <div className="login-panel">
          <Brand link={false} className="login-brand" />
          <h1>Criar organização</h1>
          <p className="login-subtitle">
            Registe a sua organização. Fica como administrador: cria as empresas, define quantos trabalhadores cada uma pode ter e
            convida os gestores.
          </p>
          <RegisterForm />
          <p className="login-switch">
            Já tem conta? <Link href="/login">Iniciar sessão</Link>
          </p>
        </div>
        <p className="login-footer">© {year} PreVita · Um produto SIGAF</p>
      </main>
    </div>
  );
}
