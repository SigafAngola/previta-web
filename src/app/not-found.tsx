import Link from "next/link";

export default function NotFound() {
  return (
    <main className="auth-layout">
      <div className="auth-card">
        <h1>Página não encontrada</h1>
        <p className="muted">O endereço não existe ou não tem acesso a este recurso.</p>
        <Link href="/" className="button button-primary">
          Ir para o painel
        </Link>
      </div>
    </main>
  );
}
