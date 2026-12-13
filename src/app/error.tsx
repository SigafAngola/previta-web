"use client";

/** Erro inesperado numa página. Em produção o Next.js não mostra detalhes; a referência permite encontrá-lo nos logs. */
export default function ErrorPage({ error, reset }: { readonly error: Error & { digest?: string }; readonly reset: () => void }) {
  return (
    <main className="auth-layout">
      <div className="auth-card" role="alert">
        <h1>Ocorreu um erro</h1>
        <p className="muted">Não foi possível mostrar esta página. Tente de novo; se continuar, contacte o suporte.</p>
        {error.digest && <p className="alert-trace">Referência: {error.digest}</p>}
        <button type="button" className="button button-primary" onClick={reset}>
          Tentar de novo
        </button>
      </div>
    </main>
  );
}
